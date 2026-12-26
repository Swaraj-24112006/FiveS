from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from devauth.serializers import DevTokenObtainPairSerializer, DevTokenRefreshSerializer


class DevLoginView(TokenObtainPairView):
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = DevTokenObtainPairSerializer


class DevRefreshView(TokenRefreshView):
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = DevTokenRefreshSerializer
