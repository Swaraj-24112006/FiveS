from rest_framework import status
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from five_s.constants import SCOPE_ALL, normalize_factory_code
from five_s.models.audit import Audit
from five_s.permissions import HasAnyFiveSRole, require_scope
from five_s.serializers.audit import AuditSerializer, CapaTicketSerializer
from five_s.services.audits import create_quick_ticket, submit_audit


def scope_audit_queryset(qs, user):
    if SCOPE_ALL not in user.five_s_mfs:
        qs = qs.filter(zone__code__in=list(user.five_s_mfs))
    if SCOPE_ALL not in user.five_s_shifts:
        qs = qs.filter(shift__in=list(user.five_s_shifts))
    return qs


class AuditListCreateView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        qs = (
            Audit.objects.select_related('zone', 'sub_line', 'overview_photo', 'critical_gate_photo')
            .prefetch_related(
                'items',
                'items__before_photo',
                'tickets',
                'tickets__zone',
                'tickets__sub_line',
                'tickets__before_photo',
                'tickets__after_photo',
            )
            .order_by('-submitted_at', '-id')
        )
        qs = scope_audit_queryset(qs, request.user)

        date_param = request.query_params.get('date')
        if date_param:
            qs = qs.filter(date=date_param)
        zone_param = request.query_params.get('zone')
        if zone_param:
            norm = normalize_factory_code(zone_param)
            require_scope(request.user, norm)
            qs = qs.filter(zone__code=norm)
        sub_line_param = request.query_params.get('sub_line')
        if sub_line_param:
            qs = qs.filter(sub_line__code=sub_line_param)
        shift_param = request.query_params.get('shift')
        if shift_param and shift_param != 'ALL':
            clean_shift = shift_param.strip().upper()
            if not request.user.has_shift_scope(clean_shift):
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied(f'Shift {clean_shift} is outside your scope.')
            qs = qs.filter(shift=clean_shift)
        audit_type = request.query_params.get('audit_type')
        if audit_type:
            qs = qs.filter(audit_type=audit_type.upper())
        status_param = request.query_params.get('status')
        if status_param:
            qs = qs.filter(status=status_param.upper())

        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        serializer = AuditSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        audit, created = submit_audit(request.data, request.user)
        return Response(
            AuditSerializer(audit).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class AuditDetailView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request, pk: int):
        try:
            audit = (
                Audit.objects.select_related('zone', 'sub_line', 'overview_photo', 'critical_gate_photo')
                .prefetch_related('items', 'tickets')
                .get(pk=pk)
            )
        except Audit.DoesNotExist:
            return Response({'detail': 'Audit not found.'}, status=status.HTTP_404_NOT_FOUND)

        require_scope(request.user, audit.zone.code, audit.shift)
        return Response(AuditSerializer(audit).data)


class QuickTicketCreateView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def post(self, request):
        ticket, created = create_quick_ticket(request.data, request.user)
        return Response(
            CapaTicketSerializer(ticket).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
