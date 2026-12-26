import jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from devauth.models import UserProfile

User = get_user_model()


class DevAuthTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='r_deshmukh', password='SecretPassword1!')
        UserProfile.objects.create(
            user=self.user,
            display_name='Rajesh Deshmukh',
            five_s_role='team_leader',
            five_s_mfs=['MF1'],
            five_s_shifts=['A'],
        )

    def test_login_emits_expected_claims_and_refresh_preserves_them(self):
        res = self.client.post(
            '/api/v1/auth/login/',
            {'username': 'r_deshmukh', 'password': 'SecretPassword1!'},
            format='json',
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertIn('access', body)
        self.assertIn('refresh', body)

        decoded = jwt.decode(body['access'], settings.JWT_SIGNING_KEY, algorithms=['HS256'])
        self.assertEqual(decoded['user_id'], self.user.id)
        self.assertEqual(decoded['username'], 'r_deshmukh')
        self.assertEqual(decoded['token_type'], 'access')
        self.assertEqual(decoded['five_s_role'], 'team_leader')
        self.assertEqual(decoded['five_s_mfs'], ['MF1'])
        self.assertEqual(decoded['five_s_shifts'], ['A'])

        ref_res = self.client.post(
            '/api/v1/auth/refresh/',
            {'refresh': body['refresh']},
            format='json',
        )
        self.assertEqual(ref_res.status_code, 200)
        ref_decoded = jwt.decode(ref_res.json()['access'], settings.JWT_SIGNING_KEY, algorithms=['HS256'])
        self.assertEqual(ref_decoded['token_type'], 'access')
        self.assertEqual(ref_decoded['username'], 'r_deshmukh')
        self.assertEqual(ref_decoded['five_s_role'], 'team_leader')

    def test_invalid_credentials_return_401(self):
        res = self.client.post(
            '/api/v1/auth/login/',
            {'username': 'r_deshmukh', 'password': 'wrong'},
            format='json',
        )
        self.assertEqual(res.status_code, 401)
