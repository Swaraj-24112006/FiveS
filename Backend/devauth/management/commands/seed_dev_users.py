from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from devauth.models import UserProfile

User = get_user_model()

DEV_USERS = [
    ('dev_coordinator', 'Dev12345!', 'Dev 5S Coordinator', 'coordinator', ['ALL'], ['ALL']),
    ('dev_plant_head', 'Dev12345!', 'Dev Plant Head', 'plant_head', ['ALL'], ['ALL']),
    ('dev_auditor', 'Dev12345!', 'Dev Quality Auditor', 'auditor', ['ALL'], ['ALL']),
    ('dev_tl_mf1_a', 'Dev12345!', 'Dev MF1 Shift A TL', 'team_leader', ['MF1'], ['A']),
    ('dev_sup_a', 'Dev12345!', 'Dev Shift A Supervisor', 'shift_supervisor', ['ALL'], ['A']),
    ('dev_mgr_mf1', 'Dev12345!', 'Dev MF1 Manager', 'mf_manager', ['MF1'], ['ALL']),
]


class Command(BaseCommand):
    help = 'Seed temporary development users for standalone devauth login testing.'

    def handle(self, *args, **options):
        created_count = 0
        for username, password, display_name, role, mfs, shifts in DEV_USERS:
            user, created = User.objects.get_or_create(username=username)
            if created:
                user.set_password(password)
                user.is_active = True
                user.save()
                created_count += 1
            UserProfile.objects.update_or_create(
                user=user,
                defaults={
                    'display_name': display_name,
                    'five_s_role': role,
                    'five_s_mfs': mfs,
                    'five_s_shifts': shifts,
                },
            )
        self.stdout.write(self.style.SUCCESS(f'Dev users ready (created {created_count}, total {len(DEV_USERS)}).'))
