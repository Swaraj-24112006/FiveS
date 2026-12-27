from django.core.management.base import BaseCommand, CommandError

from five_s.services.seed_data import (
    import_assignments_csv,
    run_seed_five_s,
    seed_dev_auditor_assignment,
)


class Command(BaseCommand):
    help = 'Seed 5S zones, sub-lines, and the 11 checklist questions safely (idempotent).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--assignments',
            type=str,
            default='',
            help='Optional path to owner-supplied CSV of ShiftAssignment rows.',
        )
        parser.add_argument(
            '--with-dev-auditor',
            action='store_true',
            default=False,
            help='Local standalone dev only: seed dev_auditor ShiftAssignment (blocked outside DEBUG+devauth).',
        )

    def handle(self, *args, **options):
        stats = run_seed_five_s()
        assignments_count = 0
        csv_path = (options.get('assignments') or '').strip()
        if csv_path:
            try:
                assignments_count = import_assignments_csv(csv_path)
            except (FileNotFoundError, ValueError) as exc:
                raise CommandError(str(exc)) from exc

        if options.get('with_dev_auditor'):
            try:
                if seed_dev_auditor_assignment():
                    assignments_count += 1
            except PermissionError as exc:
                raise CommandError(str(exc)) from exc

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded five_s: zones+={stats['zones_created']}, "
                f"sub_lines+={stats['sub_lines_created']}, "
                f"questions+={stats['questions_created']}, "
                f"options+={stats['options_created']}, "
                f"assignments_processed={assignments_count}."
            )
        )
