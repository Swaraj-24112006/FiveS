from django.conf import settings
from django.db import models

ROLE_CHOICES = [
    ('coordinator', '5S Coordinator'),
    ('auditor', 'Auditor'),
    ('team_leader', 'Team Leader'),
    ('shift_supervisor', 'Shift Supervisor'),
    ('mf_manager', 'Minifactory Manager'),
    ('plant_head', 'Plant Head'),
]


class UserProfile(models.Model):
    """Temporary standalone 5S profile deleted when merging into Cockpit."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='five_s_profile',
    )
    five_s_role = models.CharField(max_length=32, choices=ROLE_CHOICES, blank=True, default='')
    five_s_mfs = models.JSONField(default=list, blank=True)
    five_s_shifts = models.JSONField(default=list, blank=True)
    display_name = models.CharField(max_length=150, blank=True, default='')

    def __str__(self) -> str:
        return f'{self.user.username} ({self.five_s_role or "no-role"})'
