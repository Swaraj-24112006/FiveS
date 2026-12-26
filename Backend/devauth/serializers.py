from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from devauth.models import UserProfile

User = get_user_model()


def _profile_claims_for_user(user) -> dict:
    try:
        profile = user.five_s_profile
    except UserProfile.DoesNotExist:
        return {
            'username': user.username,
            'display_name': user.get_full_name() or user.username,
            'five_s_role': '',
            'five_s_mfs': [],
            'five_s_shifts': [],
        }
    return {
        'username': user.username,
        'display_name': profile.display_name or user.get_full_name() or user.username,
        'five_s_role': profile.five_s_role,
        'five_s_mfs': list(profile.five_s_mfs or []),
        'five_s_shifts': list(profile.five_s_shifts or []),
    }


class DevTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        for key, value in _profile_claims_for_user(user).items():
            token[key] = value
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        claims = _profile_claims_for_user(self.user)
        data['user'] = {
            'user_id': self.user.id,
            **claims,
        }
        return data


class DevTokenRefreshSerializer(TokenRefreshSerializer):
    def validate(self, attrs):
        refresh = RefreshToken(attrs['refresh'])
        access = refresh.access_token
        user_id = refresh.get('user_id')
        user = User.objects.filter(id=user_id, is_active=True).first()
        if user is not None:
            claims = _profile_claims_for_user(user)
        else:
            claims = {
                'username': refresh.get('username', ''),
                'display_name': refresh.get('display_name', ''),
                'five_s_role': refresh.get('five_s_role', ''),
                'five_s_mfs': refresh.get('five_s_mfs', []),
                'five_s_shifts': refresh.get('five_s_shifts', []),
            }
        for key, value in claims.items():
            access[key] = value
        return {'access': str(access)}
