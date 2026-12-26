from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from five_s.permissions import HasAnyFiveSRole, IsCoordinator, require_scope


@api_view(['GET'])
@permission_classes([HasAnyFiveSRole])
def me_view(request):
    user = request.user
    return Response(
        {
            'user_id': user.user_id,
            'username': user.username,
            'display_name': user.display_name,
            'five_s_role': user.five_s_role,
            'five_s_mfs': list(user.five_s_mfs),
            'five_s_shifts': list(user.five_s_shifts),
        }
    )


@api_view(['GET'])
@permission_classes([IsCoordinator])
def coordinator_scope_check_view(request):
    zone = request.query_params.get('zone')
    shift = request.query_params.get('shift')
    if zone:
        require_scope(request.user, zone, shift)
    return Response({'status': 'ok', 'role': request.user.five_s_role})


@api_view(['GET'])
@permission_classes([HasAnyFiveSRole])
def scope_probe_view(request):
    zone = request.query_params.get('zone', '')
    shift = request.query_params.get('shift')
    if zone:
        require_scope(request.user, zone, shift)
    return Response({'status': 'ok', 'zone': zone, 'shift': shift})
