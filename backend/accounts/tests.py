from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class RegisterAPITests(APITestCase):
    def setUp(self):
        self.register_url = reverse('auth-register')
        self.valid_payload = {
            'username': 'testcustomer',
            'email': 'customer@example.com',
            'first_name': 'Amina',
            'last_name': 'Rahman',
            'password': 'StrongPassword!2026',
            'confirm_password': 'StrongPassword!2026',
        }

    def test_successful_registration(self):
        response = self.client.post(self.register_url, self.valid_payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['username'], 'testcustomer')
        self.assertEqual(response.data['email'], 'customer@example.com')
        self.assertEqual(response.data['first_name'], 'Amina')
        self.assertEqual(response.data['last_name'], 'Rahman')
        self.assertEqual(response.data['role'], User.Role.CUSTOMER)
        self.assertNotIn('password', response.data)
        self.assertNotIn('confirm_password', response.data)

        user = User.objects.get(username='testcustomer')
        self.assertEqual(user.role, User.Role.CUSTOMER)
        self.assertTrue(user.check_password('StrongPassword!2026'))
        self.assertNotEqual(user.password, 'StrongPassword!2026')

    def test_registration_ignores_role_in_request(self):
        payload = {**self.valid_payload, 'role': 'admin'}
        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['role'], User.Role.CUSTOMER)
        user = User.objects.get(username='testcustomer')
        self.assertEqual(user.role, User.Role.CUSTOMER)

    def test_duplicate_username_fails(self):
        self.client.post(self.register_url, self.valid_payload, format='json')
        payload = {**self.valid_payload, 'email': 'other@example.com'}

        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', response.data)

    def test_duplicate_email_fails(self):
        self.client.post(self.register_url, self.valid_payload, format='json')
        payload = {**self.valid_payload, 'username': 'anotheruser'}

        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)

    def test_invalid_email_fails(self):
        payload = {**self.valid_payload, 'email': 'not-an-email'}

        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)

    def test_password_mismatch_fails(self):
        payload = {**self.valid_payload, 'confirm_password': 'DifferentPassword!2026'}

        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('confirm_password', response.data)

    def test_weak_password_fails(self):
        payload = {
            **self.valid_payload,
            'password': '123',
            'confirm_password': '123',
        }

        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password', response.data)

    def test_missing_required_fields_fails(self):
        response = self.client.post(self.register_url, {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        for field in ('username', 'email', 'first_name', 'last_name', 'password', 'confirm_password'):
            self.assertIn(field, response.data)


class LoginAPITests(APITestCase):
    def setUp(self):
        self.login_url = reverse('auth-login')
        self.user = User.objects.create_user(
            username='loginuser',
            email='loginuser@example.com',
            first_name='Zaid',
            last_name='Ali',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )

    def test_successful_login(self):
        payload = {
            'username': 'loginuser',
            'password': 'StrongPassword!2026',
        }
        response = self.client.post(self.login_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertTrue(response.data['access'])
        self.assertTrue(response.data['refresh'])
        self.assertEqual(
            response.data['user'],
            {
                'id': self.user.id,
                'username': 'loginuser',
                'email': 'loginuser@example.com',
                'first_name': 'Zaid',
                'last_name': 'Ali',
                'role': User.Role.CUSTOMER,
            },
        )
        self.assertNotIn('password', response.data['user'])

    def test_invalid_password_fails(self):
        payload = {
            'username': 'loginuser',
            'password': 'WrongPassword!2026',
        }
        response = self.client.post(self.login_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn('detail', response.data)

    def test_nonexistent_user_fails(self):
        payload = {
            'username': 'unknownuser',
            'password': 'StrongPassword!2026',
        }
        response = self.client.post(self.login_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn('detail', response.data)

    def test_missing_credentials_fails(self):
        response = self.client.post(self.login_url, {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', response.data)
        self.assertIn('password', response.data)


class MeAPITests(APITestCase):
    def setUp(self):
        self.me_url = reverse('auth-me')
        self.login_url = reverse('auth-login')
        self.user = User.objects.create_user(
            username='profileuser',
            email='profile@example.com',
            first_name='Maya',
            last_name='Nair',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )

    def test_valid_jwt_returns_user_profile(self):
        login_res = self.client.post(
            self.login_url,
            {'username': 'profileuser', 'password': 'StrongPassword!2026'},
            format='json',
        )
        access_token = login_res.data['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        response = self.client.get(self.me_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data,
            {
                'id': self.user.id,
                'username': 'profileuser',
                'email': 'profile@example.com',
                'first_name': 'Maya',
                'last_name': 'Nair',
                'role': User.Role.CUSTOMER,
            },
        )
        self.assertNotIn('password', response.data)

    def test_missing_token_returns_401(self):
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_invalid_token_returns_401(self):
        self.client.credentials(HTTP_AUTHORIZATION='Bearer invalid.jwt.token')
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_authenticated_user_can_update_profile(self):
        login_res = self.client.post(
            self.login_url,
            {'username': 'profileuser', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

        response = self.client.patch(
            self.me_url,
            {'username': 'updateduser', 'first_name': 'Meera', 'last_name': 'Menon'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], 'updateduser')
        self.assertEqual(response.data['first_name'], 'Meera')
        self.assertEqual(response.data['last_name'], 'Menon')
        self.assertNotIn('password', response.data)

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, 'updateduser')
        self.assertEqual(self.user.first_name, 'Meera')
        self.assertEqual(self.user.last_name, 'Menon')

    def test_patch_me_unauthenticated_returns_401(self):
        response = self.client.patch(self.me_url, {'first_name': 'Test'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_patch_me_duplicate_username_rejected(self):
        User.objects.create_user(
            username='takenname',
            email='taken@example.com',
            password='StrongPassword!2026',
        )
        login_res = self.client.post(
            self.login_url,
            {'username': 'profileuser', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

        response = self.client.patch(self.me_url, {'username': 'takenname'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', response.data)

    def test_patch_me_blank_fields_rejected(self):
        login_res = self.client.post(
            self.login_url,
            {'username': 'profileuser', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

        response = self.client.patch(self.me_url, {'first_name': '   '}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('first_name', response.data)

    def test_patch_me_cannot_change_role(self):
        login_res = self.client.post(
            self.login_url,
            {'username': 'profileuser', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

        response = self.client.patch(
            self.me_url,
            {'role': User.Role.ADMIN, 'first_name': 'MayaUpdated'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['role'], User.Role.CUSTOMER)
        self.user.refresh_from_db()
        self.assertEqual(self.user.role, User.Role.CUSTOMER)
        self.assertEqual(self.user.first_name, 'MayaUpdated')


from rest_framework.response import Response
from rest_framework.test import APIRequestFactory
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .permissions import IsAdminRole, IsBusinessOwner, IsCustomer


class _CustomerTestView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request):
        return Response({'ok': True})


class _BusinessOwnerTestView(APIView):
    permission_classes = [IsBusinessOwner]

    def get(self, request):
        return Response({'ok': True})


class _AdminTestView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        return Response({'ok': True})


class RolePermissionTests(APITestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.customer = User.objects.create_user(
            username='perm_customer',
            email='perm_customer@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.owner = User.objects.create_user(
            username='perm_owner',
            email='perm_owner@example.com',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.admin = User.objects.create_user(
            username='perm_admin',
            email='perm_admin@example.com',
            password='StrongPassword!2026',
            role=User.Role.ADMIN,
        )

    def _call_view(self, view_cls, user=None):
        headers = {}
        if user is not None:
            token = str(RefreshToken.for_user(user).access_token)
            headers['HTTP_AUTHORIZATION'] = f'Bearer {token}'
        request = self.factory.get('/test-rbac/', **headers)
        return view_cls.as_view()(request)

    def test_unauthenticated_requests_return_401(self):
        for view_cls in (_CustomerTestView, _BusinessOwnerTestView, _AdminTestView):
            response = self._call_view(view_cls, user=None)
            self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_customer_only_passes_customer_permission(self):
        self.assertEqual(self._call_view(_CustomerTestView, self.customer).status_code, status.HTTP_200_OK)
        self.assertEqual(self._call_view(_BusinessOwnerTestView, self.customer).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self._call_view(_AdminTestView, self.customer).status_code, status.HTTP_403_FORBIDDEN)

    def test_business_owner_only_passes_owner_permission(self):
        self.assertEqual(self._call_view(_BusinessOwnerTestView, self.owner).status_code, status.HTTP_200_OK)
        self.assertEqual(self._call_view(_CustomerTestView, self.owner).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self._call_view(_AdminTestView, self.owner).status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_only_passes_admin_permission(self):
        self.assertEqual(self._call_view(_AdminTestView, self.admin).status_code, status.HTTP_200_OK)
        self.assertEqual(self._call_view(_CustomerTestView, self.admin).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self._call_view(_BusinessOwnerTestView, self.admin).status_code, status.HTTP_403_FORBIDDEN)


class TokenRefreshAndLogoutAPITests(APITestCase):
    def setUp(self):
        self.login_url = reverse('auth-login')
        self.refresh_url = reverse('auth-token-refresh')
        self.logout_url = reverse('auth-logout')
        self.user = User.objects.create_user(
            username='tokenuser',
            email='tokenuser@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )

    def _login(self):
        res = self.client.post(
            self.login_url,
            {'username': 'tokenuser', 'password': 'StrongPassword!2026'},
            format='json',
        )
        return res.data['access'], res.data['refresh']

    def test_valid_refresh_token_returns_new_access_token(self):
        _, refresh = self._login()
        response = self.client.post(self.refresh_url, {'refresh': refresh}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertTrue(response.data['access'])

    def test_invalid_refresh_token_returns_401(self):
        response = self.client.post(
            self.refresh_url,
            {'refresh': 'invalid.refresh.token'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_logout_blacklists_refresh_token_so_it_cannot_be_reused(self):
        access, refresh = self._login()
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

        logout_res = self.client.post(self.logout_url, {'refresh': refresh}, format='json')
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        # Blacklisted refresh token must be rejected
        self.client.credentials()
        refresh_res = self.client.post(self.refresh_url, {'refresh': refresh}, format='json')
        self.assertEqual(refresh_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_unauthenticated_logout_returns_401(self):
        _, refresh = self._login()
        response = self.client.post(self.logout_url, {'refresh': refresh}, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_logout_with_invalid_or_already_blacklisted_token_returns_400(self):
        access, refresh = self._login()
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

        invalid_res = self.client.post(
            self.logout_url,
            {'refresh': 'not.a.valid.token'},
            format='json',
        )
        self.assertEqual(invalid_res.status_code, status.HTTP_400_BAD_REQUEST)

        # First logout succeeds, second logout with same token returns 400
        self.assertEqual(
            self.client.post(self.logout_url, {'refresh': refresh}, format='json').status_code,
            status.HTTP_200_OK,
        )
        second_res = self.client.post(self.logout_url, {'refresh': refresh}, format='json')
        self.assertEqual(second_res.status_code, status.HTTP_400_BAD_REQUEST)


class ChangePasswordAPITests(APITestCase):
    def setUp(self):
        self.login_url = reverse('auth-login')
        self.change_password_url = reverse('auth-change-password')
        self.user = User.objects.create_user(
            username='pwduser',
            email='pwduser@example.com',
            first_name='Nadia',
            last_name='Khan',
            password='OldPassword!2026',
            role=User.Role.CUSTOMER,
        )

    def _authenticate(self):
        login_res = self.client.post(
            self.login_url,
            {'username': 'pwduser', 'password': 'OldPassword!2026'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

    def test_successful_password_change(self):
        self._authenticate()
        response = self.client.post(
            self.change_password_url,
            {
                'current_password': 'OldPassword!2026',
                'new_password': 'NewStrongPassword!2027',
                'confirm_new_password': 'NewStrongPassword!2027',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotIn('password', response.data)

        # Old password must fail and new password must succeed
        self.client.credentials()
        old_login = self.client.post(
            self.login_url,
            {'username': 'pwduser', 'password': 'OldPassword!2026'},
            format='json',
        )
        self.assertEqual(old_login.status_code, status.HTTP_401_UNAUTHORIZED)

        new_login = self.client.post(
            self.login_url,
            {'username': 'pwduser', 'password': 'NewStrongPassword!2027'},
            format='json',
        )
        self.assertEqual(new_login.status_code, status.HTTP_200_OK)

    def test_incorrect_current_password_rejected(self):
        self._authenticate()
        response = self.client.post(
            self.change_password_url,
            {
                'current_password': 'WrongPassword!2026',
                'new_password': 'NewStrongPassword!2027',
                'confirm_new_password': 'NewStrongPassword!2027',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('current_password', response.data)

    def test_mismatched_new_passwords_rejected(self):
        self._authenticate()
        response = self.client.post(
            self.change_password_url,
            {
                'current_password': 'OldPassword!2026',
                'new_password': 'NewStrongPassword!2027',
                'confirm_new_password': 'DifferentPassword!2027',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('confirm_new_password', response.data)

    def test_weak_new_password_rejected(self):
        self._authenticate()
        response = self.client.post(
            self.change_password_url,
            {
                'current_password': 'OldPassword!2026',
                'new_password': '123',
                'confirm_new_password': '123',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('new_password', response.data)

    def test_unauthenticated_change_password_returns_401(self):
        response = self.client.post(
            self.change_password_url,
            {
                'current_password': 'OldPassword!2026',
                'new_password': 'NewStrongPassword!2027',
                'confirm_new_password': 'NewStrongPassword!2027',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class AdminUserManagementAPITests(APITestCase):
    def setUp(self):
        self.list_url = reverse('admin-user-list')
        self.login_url = reverse('auth-login')
        self.me_url = reverse('auth-me')

        self.customer = User.objects.create_user(
            username='cust_one',
            email='cust_one@example.com',
            first_name='Aarav',
            last_name='Menon',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.owner = User.objects.create_user(
            username='owner_one',
            email='owner_one@example.com',
            first_name='Diya',
            last_name='Nair',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.admin = User.objects.create_user(
            username='admin_one',
            email='admin_one@example.com',
            first_name='System',
            last_name='Admin',
            password='StrongPassword!2026',
            role=User.Role.ADMIN,
        )

    def _authenticate(self, user):
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_non_admin_and_unauthenticated_cannot_access_admin_endpoints(self):
        block_url = reverse('admin-user-block', kwargs={'pk': self.customer.id})
        unblock_url = reverse('admin-user-unblock', kwargs={'pk': self.customer.id})

        self.assertEqual(self.client.get(self.list_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.post(block_url).status_code, status.HTTP_401_UNAUTHORIZED)

        for non_admin in (self.customer, self.owner):
            self._authenticate(non_admin)
            self.assertEqual(self.client.get(self.list_url).status_code, status.HTTP_403_FORBIDDEN)
            self.assertEqual(self.client.post(block_url).status_code, status.HTTP_403_FORBIDDEN)
            self.assertEqual(self.client.post(unblock_url).status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_list_users_newest_first_without_passwords(self):
        from datetime import timedelta
        from django.utils import timezone

        now = timezone.now()
        User.objects.filter(pk=self.customer.pk).update(date_joined=now - timedelta(days=2))
        User.objects.filter(pk=self.owner.pk).update(date_joined=now - timedelta(days=1))
        User.objects.filter(pk=self.admin.pk).update(date_joined=now)

        self._authenticate(self.admin)
        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['count'], 3)
        self.assertEqual(response.data['page'], 1)
        self.assertEqual(response.data['total_pages'], 1)

        returned_ids = [item['id'] for item in response.data['results']]
        self.assertEqual(returned_ids, [self.admin.id, self.owner.id, self.customer.id])

        for item in response.data['results']:
            self.assertNotIn('password', item)
            self.assertEqual(
                set(item.keys()),
                {'id', 'username', 'email', 'first_name', 'last_name', 'role', 'is_active', 'date_joined'},
            )

    def test_backend_search_and_pagination(self):
        # Create extra users to test pagination
        for i in range(1, 12):
            User.objects.create_user(
                username=f'extra_user_{i}',
                email=f'extra_{i}@example.com',
                first_name='Extra',
                last_name=f'User{i}',
                password='StrongPassword!2026',
            )

        self._authenticate(self.admin)

        # Page 1 (10 items) and Page 2 (4 items)
        page1 = self.client.get(self.list_url, {'page': 1})
        self.assertEqual(page1.status_code, status.HTTP_200_OK)
        self.assertEqual(page1.data['count'], 14)
        self.assertEqual(page1.data['total_pages'], 2)
        self.assertEqual(len(page1.data['results']), 10)

        page2 = self.client.get(self.list_url, {'page': 2})
        self.assertEqual(page2.status_code, status.HTTP_200_OK)
        self.assertEqual(page2.data['page'], 2)
        self.assertEqual(len(page2.data['results']), 4)

        # Search by first_name / email / username
        search_res = self.client.get(self.list_url, {'search': 'Diya'})
        self.assertEqual(search_res.status_code, status.HTTP_200_OK)
        self.assertEqual(search_res.data['count'], 1)
        self.assertEqual(search_res.data['results'][0]['id'], self.owner.id)

        # Search with pagination
        extra_search = self.client.get(self.list_url, {'search': 'Extra', 'page': 2})
        self.assertEqual(extra_search.status_code, status.HTTP_200_OK)
        self.assertEqual(extra_search.data['count'], 11)
        self.assertEqual(extra_search.data['total_pages'], 2)
        self.assertEqual(len(extra_search.data['results']), 1)

        # Empty search results
        empty_res = self.client.get(self.list_url, {'search': 'NoSuchUserXYZ'})
        self.assertEqual(empty_res.status_code, status.HTTP_200_OK)
        self.assertEqual(empty_res.data['count'], 0)
        self.assertEqual(empty_res.data['results'], [])

    def test_admin_cannot_block_self(self):
        self._authenticate(self.admin)
        self_block_url = reverse('admin-user-block', kwargs={'pk': self.admin.id})
        response = self.client.post(self_block_url)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)

    def test_block_and_unblock_user_and_blocked_user_cannot_auth(self):
        self._authenticate(self.admin)
        block_url = reverse('admin-user-block', kwargs={'pk': self.customer.id})
        unblock_url = reverse('admin-user-unblock', kwargs={'pk': self.customer.id})

        # Block customer
        block_res = self.client.post(block_url)
        self.assertEqual(block_res.status_code, status.HTTP_200_OK)
        self.assertFalse(block_res.data['is_active'])
        self.customer.refresh_from_db()
        self.assertFalse(self.customer.is_active)

        # Blocked user cannot log in or access protected /api/auth/me/
        self.client.credentials()
        login_res = self.client.post(
            self.login_url,
            {'username': 'cust_one', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_401_UNAUTHORIZED)

        cust_token = str(RefreshToken.for_user(self.customer).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {cust_token}')
        self.assertEqual(self.client.get(self.me_url).status_code, status.HTTP_401_UNAUTHORIZED)

        # Unblock customer
        self._authenticate(self.admin)
        unblock_res = self.client.post(unblock_url)
        self.assertEqual(unblock_res.status_code, status.HTTP_200_OK)
        self.assertTrue(unblock_res.data['is_active'])

        # Unblocked user can log in again
        self.client.credentials()
        relogin_res = self.client.post(
            self.login_url,
            {'username': 'cust_one', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(relogin_res.status_code, status.HTTP_200_OK)
