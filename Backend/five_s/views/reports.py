from datetime import date

from django.http import HttpResponse
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from five_s.constants import SCOPE_ALL, normalize_factory_code
from five_s.models.gemba import GembaOverride
from five_s.permissions import HasAnyFiveSRole, require_scope
from five_s.services.reports import (
    build_dashboard_summary,
    build_leaderboard,
    generate_daily_csv,
    submit_gemba_override,
)
from five_s.services.time_utils import get_current_shift_and_date


class GembaOverrideSerializer(serializers.ModelSerializer):
    zone = serializers.CharField(source='zone.code', read_only=True)
    sub_line = serializers.CharField(source='sub_line.code', read_only=True, allow_null=True)
    counter_photo_id = serializers.UUIDField(source='counter_photo.id', read_only=True)
    audit_code = serializers.CharField(source='audit.code', read_only=True, allow_null=True)
    ticket_code = serializers.CharField(source='ticket.code', read_only=True, allow_null=True)

    class Meta:
        model = GembaOverride
        fields = [
            'id',
            'code',
            'zone',
            'sub_line',
            'date',
            'shift',
            'audit_id',
            'audit_code',
            'outcome',
            'category',
            'points_deducted',
            'counter_photo_id',
            'remarks',
            'plant_head_username',
            'plant_head_display_name',
            'assignee_username',
            'assignee_display_name',
            'ticket_id',
            'ticket_code',
            'created_at',
        ]


def _parse_date_and_shift(request) -> tuple[date, str]:
    raw_date = request.query_params.get('date')
    if raw_date:
        try:
            target_date = date.fromisoformat(raw_date)
        except ValueError as exc:
            raise ValidationError({'date': 'date must be YYYY-MM-DD.'}) from exc
    else:
        _, target_date = get_current_shift_and_date(timezone.now())

    shift_param = (request.query_params.get('shift') or 'ALL').strip().upper()
    if shift_param != 'ALL' and not request.user.has_shift_scope(shift_param):
        raise PermissionDenied(f'Shift {shift_param} is outside your scope.')
    return target_date, shift_param


class GembaOverrideListCreateView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        qs = GembaOverride.objects.select_related(
            'zone', 'sub_line', 'audit', 'counter_photo', 'ticket'
        ).order_by('-created_at', '-id')
        if SCOPE_ALL not in request.user.five_s_mfs:
            qs = qs.filter(zone__code__in=list(request.user.five_s_mfs))
        if SCOPE_ALL not in request.user.five_s_shifts:
            qs = qs.filter(shift__in=list(request.user.five_s_shifts))

        zone_param = request.query_params.get('zone')
        if zone_param:
            norm = normalize_factory_code(zone_param)
            require_scope(request.user, norm)
            qs = qs.filter(zone__code=norm)
        date_param = request.query_params.get('date')
        if date_param:
            qs = qs.filter(date=date_param)

        return Response(GembaOverrideSerializer(qs, many=True).data)

    def post(self, request):
        override = submit_gemba_override(request.data, request.user)
        return Response(GembaOverrideSerializer(override).data, status=status.HTTP_201_CREATED)


class DashboardSummaryView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        target_date, shift_param = _parse_date_and_shift(request)
        data = build_dashboard_summary(
            user=request.user,
            target_date=target_date,
            shift_filter=shift_param,
        )
        return Response(data)


class LeaderboardView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        month_param = request.query_params.get('month')
        zone_param = request.query_params.get('zone', 'ALL')
        if zone_param != 'ALL':
            require_scope(request.user, zone_param)
        shift_param = (request.query_params.get('shift') or 'ALL').strip().upper()
        if shift_param != 'ALL' and not request.user.has_shift_scope(shift_param):
            raise PermissionDenied(f'Shift {shift_param} is outside your scope.')
        data = build_leaderboard(
            user=request.user,
            month_str=month_param,
            zone_filter=zone_param,
            shift_filter=shift_param,
        )
        return Response(data)


class DailyCsvReportView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        target_date, shift_param = _parse_date_and_shift(request)
        csv_body = generate_daily_csv(
            user=request.user,
            target_date=target_date,
            shift_filter=shift_param,
        )
        response = HttpResponse(csv_body, content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="five_s_daily_report_{target_date.isoformat()}.csv"'
        return response
