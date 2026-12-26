from datetime import date, datetime, time, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from rest_framework.test import APITestCase

from five_s.models.audit import CapaEvent, CapaTicket
from five_s.models.master import ChecklistQuestion, ShiftAssignment, SubLine, Zone
from five_s.models.schedule import AuditSchedule, ScheduleOccurrence
from five_s.tests.test_auth_rbac import make_jwt
from five_s.tests.test_photos import FakeStorageBackend, make_image_bytes


class ScheduleAndEscalationJobTests(APITestCase):
    def setUp(self):
        call_command('seed_five_s')
        self.mf1 = Zone.objects.get(code='MF1')
        self.l1 = SubLine.objects.get(code='MF1-L1')
        self.l2 = SubLine.objects.get(code='MF1-L2')

        ShiftAssignment.objects.create(zone=self.mf1, shift='A', role='team_leader', user_id=10, username='tl_mf1_a', display_name='TL A')
        ShiftAssignment.objects.create(zone=None, shift='A', role='shift_supervisor', user_id=20, username='sup_a', display_name='Sup A')
        ShiftAssignment.objects.create(zone=self.mf1, shift='ALL', role='mf_manager', user_id=30, username='mgr_mf1', display_name='Mgr MF1')
        ShiftAssignment.objects.create(zone=None, shift='ALL', role='coordinator', user_id=40, username='coord_5s', display_name='Coord 5S')

        self.ist = ZoneInfo('Asia/Kolkata')
        self.fake_storage = FakeStorageBackend()
        self.coord_token = make_jwt(user_id=40, username='coord_5s', role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.aud1_token = make_jwt(user_id=50, username='aud_1', role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.aud2_token = make_jwt(user_id=51, username='aud_2', role='auditor', mfs=['ALL'], shifts=['ALL'])

    def _upload_overview(self, token: str, shift: str = 'A') -> str:
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            res = self.client.post(
                '/api/v1/five-s/photos/',
                {
                    'file': SimpleUploadedFile('ov.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'),
                    'kind': 'overview',
                    'zone': 'MF1',
                    'shift': shift,
                },
                format='multipart',
            )
        self.assertEqual(res.status_code, 201)
        return res.json()['id']

    def test_generate_occurrences_across_month_end_and_idempotency(self):
        # Dec 28 2026 -> 14 days spans Dec 28..Jan 10 across year/month boundary
        AuditSchedule.objects.create(
            code='PLN-001',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Shift-Wise',
            shift='ALL',
            due_time=time(7, 30),
            start_date=date(2026, 12, 28),
            active=True,
        )
        AuditSchedule.objects.create(
            code='PLN-002',
            zone=self.mf1,
            sub_line=self.l2,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Bi-Weekly',
            shift='A',
            due_time=time(8, 0),
            start_date=date(2026, 12, 28),
            active=True,
        )

        fixed_now = datetime(2026, 12, 28, 7, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=fixed_now.isoformat())

        # 14 days * 3 shifts = 42 Shift-Wise occurrences + 1 Bi-Weekly occurrence on Dec 28 (next is Jan 11 > 14 days)
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule__code='PLN-001').count(), 42)
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule__code='PLN-002').count(), 1)
        self.assertTrue(
            ScheduleOccurrence.objects.filter(schedule__code='PLN-001', due_date=date(2027, 1, 1), shift='C').exists()
        )

        # Rerun changes nothing
        call_command('generate_occurrences', now=fixed_now.isoformat())
        self.assertEqual(ScheduleOccurrence.objects.count(), 43)

        # Before 07:30 on Dec 28 -> DUE_TODAY; at 07:31 -> OVERDUE
        occ_a = ScheduleOccurrence.objects.get(schedule__code='PLN-001', due_date=date(2026, 12, 28), shift='A')
        self.assertEqual(occ_a.status, 'DUE_TODAY')

        after_due = datetime(2026, 12, 28, 7, 31, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('mark_overdue', now=after_due.isoformat())
        occ_a.refresh_from_db()
        self.assertEqual(occ_a.status, 'OVERDUE')

        # Rerun mark_overdue changes nothing
        call_command('mark_overdue', now=after_due.isoformat())
        occ_a.refresh_from_db()
        self.assertEqual(occ_a.status, 'OVERDUE')

    def test_planned_audit_completes_only_named_occurrence_assigned_to_user(self):
        sched = AuditSchedule.objects.create(
            code='PLN-010',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(9, 0),
            start_date=date(2026, 12, 25),
            active=True,
        )
        now_ist = datetime(2026, 12, 25, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=now_ist.isoformat())

        occs = list(ScheduleOccurrence.objects.filter(schedule=sched).order_by('due_date'))
        target_occ = occs[0]
        next_occ = occs[1]

        questions = list(ChecklistQuestion.objects.filter(zone__isnull=True, active=True))
        items = [{'question_id': q.id, 'score': 5} for q in questions]

        # Wrong auditor gets 403
        ov2 = self._upload_overview(self.aud2_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud2_token}')
        res_wrong_aud = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'PLANNED',
                'shift': 'A',
                'timing': 'Shift-Start',
                'schedule_occurrence_id': target_occ.id,
                'overview_photo_id': ov2,
                'critical_gate_passed': True,
                'items': items,
                'client_request_id': 'pln-wrong-aud',
            },
            format='json',
        )
        self.assertEqual(res_wrong_aud.status_code, 403)

        # Missing occurrence id returns 400
        ov1 = self._upload_overview(self.aud1_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        res_no_occ = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'PLANNED',
                'shift': 'A',
                'timing': 'Shift-Start',
                'overview_photo_id': ov1,
                'critical_gate_passed': True,
                'items': items,
                'client_request_id': 'pln-missing-occ',
            },
            format='json',
        )
        self.assertEqual(res_no_occ.status_code, 400)

        # Assigned auditor completes target_occ, leaving next_occ open
        res_ok = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'PLANNED',
                'shift': 'A',
                'timing': 'Shift-Start',
                'schedule_occurrence_id': target_occ.id,
                'overview_photo_id': ov1,
                'critical_gate_passed': True,
                'items': items,
                'client_request_id': 'pln-ok-1',
            },
            format='json',
        )
        self.assertEqual(res_ok.status_code, 201, res_ok.content)
        target_occ.refresh_from_db()
        next_occ.refresh_from_db()
        self.assertEqual(target_occ.status, 'COMPLETED')
        self.assertNotEqual(next_occ.status, 'COMPLETED')

        # Re-submitting against completed occurrence returns 409
        ov1_b = self._upload_overview(self.aud1_token, 'A')
        res_dup_occ = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'PLANNED',
                'shift': 'A',
                'timing': 'Shift-Start',
                'schedule_occurrence_id': target_occ.id,
                'overview_photo_id': ov1_b,
                'critical_gate_passed': True,
                'items': items,
                'client_request_id': 'pln-ok-2',
            },
            format='json',
        )
        self.assertEqual(res_dup_occ.status_code, 409)

    def test_escalate_overdue_across_shift_end_and_midnight(self):
        # Create ticket at 11:30 IST in Shift A (target 4h = 15:30 IST, shift A ends 14:30 IST)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            b_res = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': SimpleUploadedFile('b.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'), 'kind': 'before', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
        t_created = datetime(2026, 12, 25, 11, 30, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        with patch('five_s.services.audits.timezone.now', return_value=t_created):
            t_res = self.client.post(
                '/api/v1/five-s/tickets/quick/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'shift': 'A',
                    'category': 'SHINE',
                    'before_photo_id': b_res.json()['id'],
                    'description': 'Floor oil residue',
                    'target_tat_hours': 4,
                },
                format='json',
            )
        tid = t_res.json()['id']

        # At 14:40 IST (shift ended, target 15:30 NOT yet passed) -> does NOT escalate
        t_1440 = datetime(2026, 12, 25, 14, 40, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('escalate_overdue', now=t_1440.isoformat())
        self.assertEqual(CapaTicket.objects.get(pk=tid).status, 'OPEN_PENDING_CLOSURE')

        # At 15:35 IST (BOTH shift end AND target time passed) -> escalates as 'system'
        t_1535 = datetime(2026, 12, 25, 15, 35, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('escalate_overdue', now=t_1535.isoformat())
        ticket = CapaTicket.objects.get(pk=tid)
        self.assertEqual(ticket.status, 'ESCALATED_TO_MANAGER')
        self.assertEqual(ticket.escalated_by_username, 'system')
        self.assertTrue(CapaEvent.objects.filter(ticket=ticket, actor_username='system', action='SYSTEM_ESCALATE').exists())

        # Rerun changes nothing
        call_command('escalate_overdue', now=t_1535.isoformat())
        self.assertEqual(CapaEvent.objects.filter(ticket=ticket, action='SYSTEM_ESCALATE').count(), 1)

    def test_run_five_s_jobs_combines_generate_mark_and_escalate_idempotently(self):
        AuditSchedule.objects.create(
            code='PLN-JOB',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(7, 30),
            start_date=date(2026, 12, 25),
            active=True,
        )

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            b_res = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': SimpleUploadedFile('job.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'), 'kind': 'before', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
        t_created = datetime(2026, 12, 25, 11, 30, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        with patch('five_s.services.audits.timezone.now', return_value=t_created):
            t_res = self.client.post(
                '/api/v1/five-s/tickets/quick/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'shift': 'A',
                    'category': 'SHINE',
                    'before_photo_id': b_res.json()['id'],
                    'description': 'Combined job escalation test',
                    'target_tat_hours': 4,
                },
                format='json',
            )
        tid = t_res.json()['id']

        run_at = datetime(2026, 12, 25, 15, 40, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('run_five_s_jobs', now=run_at.isoformat())
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule__code='PLN-JOB').count(), 14)
        self.assertEqual(
            ScheduleOccurrence.objects.get(schedule__code='PLN-JOB', due_date=date(2026, 12, 25)).status,
            'OVERDUE',
        )
        self.assertEqual(CapaTicket.objects.get(pk=tid).status, 'ESCALATED_TO_MANAGER')

        # Second run is completely idempotent
        call_command('run_five_s_jobs', now=run_at.isoformat())
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule__code='PLN-JOB').count(), 14)
        self.assertEqual(CapaEvent.objects.filter(ticket_id=tid, action='SYSTEM_ESCALATE').count(), 1)
