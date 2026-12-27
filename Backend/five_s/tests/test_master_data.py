import tempfile
from pathlib import Path

from django.conf import settings
from django.core.management import CommandError, call_command
from django.test import override_settings
from rest_framework.test import APITestCase

from five_s.models.master import ChecklistQuestion, ShiftAssignment, SubLine, Zone
from five_s.services.people import PeopleResolutionError, resolve_people
from five_s.tests.test_auth_rbac import make_jwt


class MasterDataAndChecklistTests(APITestCase):
    def test_seed_is_idempotent_and_preserves_coordinator_edits(self):
        call_command('seed_five_s')
        self.assertEqual(Zone.objects.count(), 4)
        self.assertEqual(SubLine.objects.count(), 28)
        self.assertEqual(ChecklistQuestion.objects.count(), 11)
        self.assertTrue(Zone.objects.filter(code='M/C').exists())
        self.assertEqual(ShiftAssignment.objects.count(), 0)

        q1 = ChecklistQuestion.objects.get(code='Q1', zone__isnull=True)
        q1.text = 'Coordinator updated Q1 text'
        q1.save()

        # Run seed a second time
        call_command('seed_five_s')
        self.assertEqual(Zone.objects.count(), 4)
        self.assertEqual(SubLine.objects.count(), 28)
        self.assertEqual(ChecklistQuestion.objects.count(), 11)
        q1.refresh_from_db()
        self.assertEqual(q1.text, 'Coordinator updated Q1 text')

    def test_people_resolution_and_missing_assignment_error(self):
        call_command('seed_five_s')
        csv_content = (
            'zone,sub_line,shift,role,user_id,username,display_name,active\n'
            'MF1,,A,team_leader,10,tl_mf1_a,Rajesh Deshmukh,true\n'
            'PLANT,,A,shift_supervisor,11,sup_a,Prakash Shinde,true\n'
            'MF1,,ALL,mf_manager,12,mgr_mf1,Vikram Patil,true\n'
            'PLANT,,ALL,coordinator,13,coord_5s,Anand Kulkarni,true\n'
        )
        with tempfile.NamedTemporaryFile('w', suffix='.csv', delete=False, encoding='utf-8') as tmp:
            tmp.write(csv_content)
            tmp_path = Path(tmp.name)

        try:
            call_command('seed_five_s', assignments=str(tmp_path))
        finally:
            tmp_path.unlink(missing_ok=True)

        mf1 = Zone.objects.get(code='MF1')
        resolved = resolve_people(mf1, None, 'A')
        self.assertEqual(resolved.team_leader.username, 'tl_mf1_a')
        self.assertEqual(resolved.shift_supervisor.username, 'sup_a')
        self.assertEqual(resolved.mf_manager.username, 'mgr_mf1')
        self.assertEqual(resolved.coordinator.username, 'coord_5s')

        # Missing Shift B team leader returns clear error
        with self.assertRaises(PeopleResolutionError) as ctx:
            resolve_people(mf1, None, 'B')
        self.assertIn('team_leader', str(ctx.exception))
        self.assertIn('MF1', str(ctx.exception))

        # HTTP endpoint also surfaces clear 400 error when missing
        token = make_jwt(role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        bad_res = self.client.get('/api/v1/five-s/people/resolve/?zone=MF1&shift=B')
        self.assertEqual(bad_res.status_code, 400)
        self.assertIn('team_leader', bad_res.json()['detail'])

    def test_coordinator_only_edits_and_zone_override(self):
        call_command('seed_five_s')
        q1 = ChecklistQuestion.objects.get(code='Q1', zone__isnull=True)

        # Non-coordinator cannot edit
        auditor_token = make_jwt(role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {auditor_token}')
        res_forbidden = self.client.patch(
            f'/api/v1/five-s/checklist/{q1.id}/',
            {'text': 'Hack'},
            format='json',
        )
        self.assertEqual(res_forbidden.status_code, 403)

        # Coordinator can edit and add zone override
        coord_token = make_jwt(role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')
        res_edit = self.client.patch(
            f'/api/v1/five-s/checklist/{q1.id}/',
            {'text': 'Updated global Q1'},
            format='json',
        )
        self.assertEqual(res_edit.status_code, 200)

        res_override = self.client.post(
            '/api/v1/five-s/checklist/',
            {
                'code': 'Q1',
                'pillar': 'STANDARDIZE',
                'text': 'MF3 ESD Standard available?',
                'order': 1,
                'active': True,
                'zone': 'MF3',
                'options': [
                    {'score': 1, 'label': '1'},
                    {'score': 2, 'label': '2'},
                    {'score': 3, 'label': '3'},
                    {'score': 4, 'label': '4'},
                    {'score': 5, 'label': '5'},
                ],
            },
            format='json',
        )
        self.assertEqual(res_override.status_code, 201, res_override.content)

        mf3_list = self.client.get('/api/v1/five-s/checklist/?zone=MF3').json()
        self.assertEqual(len(mf3_list), 11)
        self.assertEqual(mf3_list[0]['text'], 'MF3 ESD Standard available?')

        mf1_list = self.client.get('/api/v1/five-s/checklist/?zone=MF1').json()
        self.assertEqual(mf1_list[0]['text'], 'Updated global Q1')

    def test_seed_dev_auditor_is_blocked_outside_debug_and_devauth(self):
        with override_settings(DEBUG=False):
            with self.assertRaises(CommandError):
                call_command('seed_five_s', with_dev_auditor=True)
        self.assertFalse(ShiftAssignment.objects.filter(username='dev_auditor').exists())

        without_devauth = [app for app in settings.INSTALLED_APPS if app != 'devauth']
        with override_settings(DEBUG=True, INSTALLED_APPS=without_devauth):
            with self.assertRaises(CommandError):
                call_command('seed_five_s', with_dev_auditor=True)
        self.assertFalse(ShiftAssignment.objects.filter(username='dev_auditor').exists())

        with override_settings(DEBUG=True):
            call_command('seed_five_s', with_dev_auditor=True)
        self.assertTrue(
            ShiftAssignment.objects.filter(role='auditor', username='dev_auditor', active=True).exists()
        )
