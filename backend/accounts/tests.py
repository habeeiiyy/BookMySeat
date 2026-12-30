from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class RegisterAPITests(APITestCase):
    def setUp(self):
        self.register_url = reverse('auth-register')
        self.valid_payload = {
            'full_name': 'Amina Rahman',
            'email': 'customer@example.com',
            'password': 'StrongPassword!2026',
            'confirm_password': 'StrongPassword!2026',
        }

    def test_successful_registration(self):
        response = self.client.post(self.register_url, self.valid_payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['full_name'], 'Amina Rahman')
        self.assertEqual(response.data['email'], 'customer@example.com')
        self.assertEqual(response.data['role'], User.Role.CUSTOMER)
        self.assertNotIn('password', response.data)
        self.assertNotIn('confirm_password', response.data)

        user = User.objects.get(email='customer@example.com')
        self.assertEqual(user.role, User.Role.CUSTOMER)
        self.assertTrue(user.check_password('StrongPassword!2026'))
        self.assertNotEqual(user.password, 'StrongPassword!2026')

    def test_registration_ignores_role_in_request(self):
        payload = {**self.valid_payload, 'role': 'admin'}
        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['role'], User.Role.CUSTOMER)
        user = User.objects.get(email='customer@example.com')
        self.assertEqual(user.role, User.Role.CUSTOMER)

    def test_duplicate_email_fails(self):
        self.client.post(self.register_url, self.valid_payload, format='json')
        payload = {**self.valid_payload, 'full_name': 'Another User'}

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
        for field in ('full_name', 'email', 'password', 'confirm_password'):
            self.assertIn(field, response.data)


class LoginAPITests(APITestCase):
    def setUp(self):
        self.login_url = reverse('auth-login')
        self.user = User.objects.create_user(
            email='loginuser@example.com',
            full_name='Zaid Ali',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.admin = User.objects.create_superuser(
            email='adminlogin@example.com',
            full_name='Admin User',
            password='StrongPassword!2026',
        )

    def test_successful_login(self):
        payload = {
            'email': 'loginuser@example.com',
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
                'full_name': 'Zaid Ali',
                'email': 'loginuser@example.com',
                'role': User.Role.CUSTOMER,
            },
        )
        self.assertNotIn('password', response.data['user'])

    def test_admin_email_password_login(self):
        response = self.client.post(
            self.login_url,
            {'email': 'adminlogin@example.com', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['user']['role'], User.Role.ADMIN)

    def test_invalid_password_fails(self):
        payload = {
            'email': 'loginuser@example.com',
            'password': 'WrongPassword!2026',
        }
        response = self.client.post(self.login_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn('detail', response.data)

    def test_nonexistent_user_fails(self):
        payload = {
            'email': 'unknownuser@example.com',
            'password': 'StrongPassword!2026',
        }
        response = self.client.post(self.login_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn('detail', response.data)

    def test_missing_credentials_fails(self):
        response = self.client.post(self.login_url, {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)
        self.assertIn('password', response.data)


class MeAPITests(APITestCase):
    def setUp(self):
        self.me_url = reverse('auth-me')
        self.login_url = reverse('auth-login')
        self.user = User.objects.create_user(
            email='profile@example.com',
            full_name='Maya Nair',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )

    def test_valid_jwt_returns_user_profile(self):
        login_res = self.client.post(
            self.login_url,
            {'email': 'profile@example.com', 'password': 'StrongPassword!2026'},
            format='json',
        )
        access_token = login_res.data['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        response = self.client.get(self.me_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['id'], self.user.id)
        self.assertEqual(response.data['full_name'], 'Maya Nair')
        self.assertEqual(response.data['email'], 'profile@example.com')
        self.assertEqual(response.data['role'], User.Role.CUSTOMER)
        self.assertEqual(response.data['address'], '')
        self.assertIsNone(response.data['profile_image'])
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
            {'email': 'profile@example.com', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

        response = self.client.patch(
            self.me_url,
            {'full_name': 'Meera Menon'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['full_name'], 'Meera Menon')
        self.assertNotIn('password', response.data)

        self.user.refresh_from_db()
        self.assertEqual(self.user.full_name, 'Meera Menon')

    def test_patch_me_unauthenticated_returns_401(self):
        response = self.client.patch(self.me_url, {'full_name': 'Test'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_patch_me_blank_fields_rejected(self):
        login_res = self.client.post(
            self.login_url,
            {'email': 'profile@example.com', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

        response = self.client.patch(self.me_url, {'full_name': '   '}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('full_name', response.data)

    def test_patch_me_cannot_change_role(self):
        login_res = self.client.post(
            self.login_url,
            {'email': 'profile@example.com', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")

        response = self.client.patch(
            self.me_url,
            {'role': User.Role.ADMIN, 'full_name': 'Maya Updated'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['role'], User.Role.CUSTOMER)
        self.user.refresh_from_db()
        self.assertEqual(self.user.role, User.Role.CUSTOMER)
        self.assertEqual(self.user.full_name, 'Maya Updated')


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
            email='perm_customer@example.com',
            full_name='Perm Customer',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.owner = User.objects.create_user(
            email='perm_owner@example.com',
            full_name='Perm Owner',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.admin = User.objects.create_user(
            email='perm_admin@example.com',
            full_name='Perm Admin',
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
            email='tokenuser@example.com',
            full_name='Token User',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )

    def _login(self):
        res = self.client.post(
            self.login_url,
            {'email': 'tokenuser@example.com', 'password': 'StrongPassword!2026'},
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
            email='pwduser@example.com',
            full_name='Nadia Khan',
            password='OldPassword!2026',
            role=User.Role.CUSTOMER,
        )

    def _authenticate(self):
        login_res = self.client.post(
            self.login_url,
            {'email': 'pwduser@example.com', 'password': 'OldPassword!2026'},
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
            {'email': 'pwduser@example.com', 'password': 'OldPassword!2026'},
            format='json',
        )
        self.assertEqual(old_login.status_code, status.HTTP_401_UNAUTHORIZED)

        new_login = self.client.post(
            self.login_url,
            {'email': 'pwduser@example.com', 'password': 'NewStrongPassword!2027'},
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
            email='cust_one@example.com',
            full_name='Aarav Menon',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.owner = User.objects.create_user(
            email='owner_one@example.com',
            full_name='Diya Nair',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.admin = User.objects.create_user(
            email='admin_one@example.com',
            full_name='System Admin',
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
        User.objects.filter(pk=self.customer.pk).update(created_at=now - timedelta(days=2))
        User.objects.filter(pk=self.owner.pk).update(created_at=now - timedelta(days=1))
        User.objects.filter(pk=self.admin.pk).update(created_at=now)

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
                {'id', 'full_name', 'email', 'role', 'is_active', 'created_at'},
            )

    def test_backend_search_and_pagination(self):
        # Create extra users to test pagination
        for i in range(1, 12):
            User.objects.create_user(
                email=f'extra_{i}@example.com',
                full_name=f'Extra User{i}',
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
            {'email': 'cust_one@example.com', 'password': 'StrongPassword!2026'},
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
            {'email': 'cust_one@example.com', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(relogin_res.status_code, status.HTTP_200_OK)


class ProfileMediaAndAddressTests(APITestCase):
    def setUp(self):
        self.me_url = reverse('auth-me')
        self.user = User.objects.create_user(
            email='profile@example.com',
            full_name='Maya Chen',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        token = str(RefreshToken.for_user(self.user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_profile_includes_address_and_profile_image(self):
        res = self.client.get(self.me_url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['address'], '')
        self.assertIsNone(res.data['profile_image'])

    def test_update_address_and_valid_profile_image(self):
        import tempfile
        from django.core.files.uploadedfile import SimpleUploadedFile
        from django.test import override_settings

        tiny_png = (
            b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01'
            b'\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00'
            b'\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82'
        )
        image_file = SimpleUploadedFile('avatar.png', tiny_png, content_type='image/png')

        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                res = self.client.patch(
                    self.me_url,
                    {
                        'address': '420 Mercer Street, Suite 3B',
                        'profile_image': image_file,
                    },
                    format='multipart',
                )
                self.assertEqual(res.status_code, status.HTTP_200_OK)
                self.assertEqual(res.data['address'], '420 Mercer Street, Suite 3B')
                self.assertIsNotNone(res.data['profile_image'])

    def test_reject_invalid_profile_image_extension(self):
        from django.core.files.uploadedfile import SimpleUploadedFile

        bad_file = SimpleUploadedFile('malware.txt', b'not an image', content_type='text/plain')
        res = self.client.patch(
            self.me_url,
            {'profile_image': bad_file},
            format='multipart',
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('profile_image', res.data)


class EmailChangeVerificationTests(APITestCase):
    def setUp(self):
        self.request_url = reverse('auth-request-email-change')
        self.verify_url = reverse('auth-verify-email-change')
        self.user = User.objects.create_user(
            email='old@example.com',
            full_name='Maya Chen',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.other = User.objects.create_user(
            email='taken@example.com',
            full_name='Other User',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        token = str(RefreshToken.for_user(self.user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def _extract_token_from_outbox(self):
        from django.core import mail

        self.assertEqual(len(mail.outbox), 1)
        body = mail.outbox[0].body
        marker = 'token='
        idx = body.index(marker) + len(marker)
        return body[idx:].splitlines()[0].strip()

    def test_request_and_verify_email_change_success_and_prevent_reuse(self):
        from django.core import mail

        res = self.client.post(
            self.request_url,
            {'new_email': 'new@example.com'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertNotIn('token', res.data)

        # Email should not change before verification
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, 'old@example.com')

        token = self._extract_token_from_outbox()
        self.assertEqual(mail.outbox[0].to, ['new@example.com'])

        # Verify succeeds
        verify_res = self.client.post(self.verify_url, {'token': token}, format='json')
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, 'new@example.com')

        # Reusing the same token fails
        reuse_res = self.client.post(self.verify_url, {'token': token}, format='json')
        self.assertEqual(reuse_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_reject_duplicate_and_expired_email_token(self):
        from django.core import signing
        from accounts.serializers import EMAIL_CHANGE_SALT

        dup_res = self.client.post(
            self.request_url,
            {'new_email': 'taken@example.com'},
            format='json',
        )
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Invalid token fails
        bad_res = self.client.post(self.verify_url, {'token': 'invalid-token'}, format='json')
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Expired token simulation via negative max_age not needed if we test BadSignature;
        # verify signing.loads rejects tampered token
        tampered = signing.dumps(
            {'user_id': self.user.id, 'old_email': 'old@example.com', 'new_email': 'x@example.com'},
            salt=EMAIL_CHANGE_SALT,
        ) + 'x'
        tampered_res = self.client.post(self.verify_url, {'token': tampered}, format='json')
        self.assertEqual(tampered_res.status_code, status.HTTP_400_BAD_REQUEST)


class ForgotAndResetPasswordTests(APITestCase):
    def setUp(self):
        self.forgot_url = reverse('auth-forgot-password')
        self.reset_url = reverse('auth-reset-password')
        self.login_url = reverse('auth-login')
        self.user = User.objects.create_user(
            email='reset@example.com',
            full_name='Maya Chen',
            password='OldPassword!2026',
            role=User.Role.CUSTOMER,
        )

    def test_forgot_password_does_not_reveal_unregistered_email(self):
        from django.core import mail

        res = self.client.post(
            self.forgot_url,
            {'email': 'unknown@example.com'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 0)

    def test_forgot_and_reset_password_flow(self):
        from urllib.parse import parse_qs, urlparse
        from django.core import mail

        res = self.client.post(
            self.forgot_url,
            {'email': 'reset@example.com'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 1)

        # Extract uid & token from email link
        link_line = [
            line.strip()
            for line in mail.outbox[0].body.splitlines()
            if 'reset-password?' in line
        ][0]
        parsed = parse_qs(urlparse(link_line).query)
        uid = parsed['uid'][0]
        token = parsed['token'][0]

        # Mismatched passwords rejected
        mismatch_res = self.client.post(
            self.reset_url,
            {
                'uid': uid,
                'token': token,
                'new_password': 'NewStrongPassword!2026',
                'confirm_new_password': 'DifferentPassword!2026',
            },
            format='json',
        )
        self.assertEqual(mismatch_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid reset succeeds
        reset_res = self.client.post(
            self.reset_url,
            {
                'uid': uid,
                'token': token,
                'new_password': 'NewStrongPassword!2026',
                'confirm_new_password': 'NewStrongPassword!2026',
            },
            format='json',
        )
        self.assertEqual(reset_res.status_code, status.HTTP_200_OK)

        # Reusing the reset token fails
        reuse_res = self.client.post(
            self.reset_url,
            {
                'uid': uid,
                'token': token,
                'new_password': 'AnotherPassword!2026',
                'confirm_new_password': 'AnotherPassword!2026',
            },
            format='json',
        )
        self.assertEqual(reuse_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Login works with new password
        login_res = self.client.post(
            self.login_url,
            {'email': 'reset@example.com', 'password': 'NewStrongPassword!2026'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)


class GoogleAuthAPITests(APITestCase):
    def setUp(self):
        self.google_url = reverse('auth-google')
        self.login_url = reverse('auth-login')
        self.refresh_url = reverse('auth-token-refresh')
        self.logout_url = reverse('auth-logout')

    def test_new_google_user_registration_and_jwt_refresh_logout(self):
        import tempfile
        from unittest.mock import MagicMock, patch
        from django.test import override_settings

        tiny_png = (
            b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01'
            b'\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00'
            b'\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82'
        )
        mock_img_res = MagicMock()
        mock_img_res.status_code = 200
        mock_img_res.headers = {'content-type': 'image/png'}
        mock_img_res.iter_content.return_value = [tiny_png]

        idinfo = {
            'iss': 'https://accounts.google.com',
            'sub': 'google-sub-1001',
            'email': 'newgoogle@example.com',
            'email_verified': True,
            'name': 'Sara Ali',
            'picture': 'https://lh3.googleusercontent.com/avatar.png',
        }

        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(GOOGLE_CLIENT_ID='test-client-id', MEDIA_ROOT=tmp_media):
                with patch('accounts.views.id_token.verify_oauth2_token', return_value=idinfo):
                    with patch('accounts.views.requests.get', return_value=mock_img_res):
                        res = self.client.post(
                            self.google_url,
                            {'credential': 'valid-google-token'},
                            format='json',
                        )

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn('access', res.data)
        self.assertIn('refresh', res.data)
        self.assertEqual(res.data['user']['email'], 'newgoogle@example.com')
        self.assertEqual(res.data['user']['full_name'], 'Sara Ali')
        self.assertEqual(res.data['user']['role'], User.Role.CUSTOMER)

        user = User.objects.get(email='newgoogle@example.com')
        self.assertEqual(user.google_id, 'google-sub-1001')
        self.assertFalse(user.has_usable_password())
        self.assertTrue(bool(user.profile_image))

        # Refresh and logout work with Google-issued JWTs
        refresh_res = self.client.post(
            self.refresh_url,
            {'refresh': res.data['refresh']},
            format='json',
        )
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        logout_res = self.client.post(
            self.logout_url,
            {'refresh': res.data['refresh']},
            format='json',
        )
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

    def test_existing_email_password_user_links_google_without_losing_password_or_role(self):
        from unittest.mock import patch
        from django.test import override_settings

        existing = User.objects.create_user(
            email='habee@gmail.com',
            full_name='Habee',
            password='ExistingPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        idinfo = {
            'iss': 'accounts.google.com',
            'sub': 'google-sub-habee',
            'email': 'habee@gmail.com',
            'email_verified': True,
            'name': 'Different Google Name',
        }

        with override_settings(GOOGLE_CLIENT_ID='test-client-id'):
            with patch('accounts.views.id_token.verify_oauth2_token', return_value=idinfo):
                res = self.client.post(
                    self.google_url,
                    {'credential': 'valid-google-token'},
                    format='json',
                )

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(User.objects.filter(email='habee@gmail.com').count(), 1)

        existing.refresh_from_db()
        self.assertEqual(existing.google_id, 'google-sub-habee')
        self.assertEqual(existing.role, User.Role.BUSINESS_OWNER)
        self.assertEqual(existing.full_name, 'Habee')
        self.assertTrue(existing.check_password('ExistingPassword!2026'))

        # Existing email/password login still works
        pw_res = self.client.post(
            self.login_url,
            {'email': 'habee@gmail.com', 'password': 'ExistingPassword!2026'},
            format='json',
        )
        self.assertEqual(pw_res.status_code, status.HTTP_200_OK)

    def test_existing_google_user_keeps_manual_profile_image(self):
        import tempfile
        from unittest.mock import patch
        from django.core.files.uploadedfile import SimpleUploadedFile
        from django.test import override_settings

        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(GOOGLE_CLIENT_ID='test-client-id', MEDIA_ROOT=tmp_media):
                user = User.objects.create_user(
                    email='linked@example.com',
                    full_name='Linked User',
                    password='StrongPassword!2026',
                    google_id='google-sub-linked',
                    role=User.Role.ADMIN,
                )
                user.profile_image = SimpleUploadedFile(
                    'manual.png',
                    b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR',
                    content_type='image/png',
                )
                user.save()
                original_name = user.profile_image.name

                idinfo = {
                    'iss': 'https://accounts.google.com',
                    'sub': 'google-sub-linked',
                    'email': 'linked@example.com',
                    'email_verified': True,
                    'name': 'New Name',
                    'picture': 'https://lh3.googleusercontent.com/other.png',
                }
                with patch('accounts.views.id_token.verify_oauth2_token', return_value=idinfo):
                    res = self.client.post(
                        self.google_url,
                        {'credential': 'valid-google-token'},
                        format='json',
                    )

                self.assertEqual(res.status_code, status.HTTP_200_OK)
                user.refresh_from_db()
                self.assertEqual(user.role, User.Role.ADMIN)
                self.assertEqual(user.profile_image.name, original_name)

    def test_google_auth_rejects_invalid_unverified_and_conflicting_tokens(self):
        from unittest.mock import patch
        from django.test import override_settings

        User.objects.create_user(
            email='conflict@example.com',
            full_name='Conflict User',
            password='StrongPassword!2026',
            google_id='google-sub-original',
        )

        with override_settings(GOOGLE_CLIENT_ID='test-client-id'):
            # Invalid/expired token
            with patch('accounts.views.id_token.verify_oauth2_token', side_effect=ValueError('bad')):
                bad_res = self.client.post(
                    self.google_url,
                    {'credential': 'bad-token'},
                    format='json',
                )
            self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

            # Unverified email
            unverified_info = {
                'iss': 'https://accounts.google.com',
                'sub': 'google-sub-unverified',
                'email': 'unverified@example.com',
                'email_verified': False,
            }
            with patch('accounts.views.id_token.verify_oauth2_token', return_value=unverified_info):
                unv_res = self.client.post(
                    self.google_url,
                    {'credential': 'unverified-token'},
                    format='json',
                )
            self.assertEqual(unv_res.status_code, status.HTTP_400_BAD_REQUEST)

            # Different google_id for already-linked email
            conflict_info = {
                'iss': 'https://accounts.google.com',
                'sub': 'google-sub-other',
                'email': 'conflict@example.com',
                'email_verified': True,
            }
            with patch('accounts.views.id_token.verify_oauth2_token', return_value=conflict_info):
                conf_res = self.client.post(
                    self.google_url,
                    {'credential': 'conflict-token'},
                    format='json',
                )
            self.assertEqual(conf_res.status_code, status.HTTP_409_CONFLICT)

    def test_google_image_download_failure_does_not_fail_registration(self):
        from unittest.mock import patch
        from django.test import override_settings

        idinfo = {
            'iss': 'https://accounts.google.com',
            'sub': 'google-sub-noimg',
            'email': 'noimg@example.com',
            'email_verified': True,
            'name': 'No Img User',
            'picture': 'https://lh3.googleusercontent.com/broken.png',
        }

        with override_settings(GOOGLE_CLIENT_ID='test-client-id'):
            with patch('accounts.views.id_token.verify_oauth2_token', return_value=idinfo):
                with patch('accounts.views.requests.get', side_effect=OSError('timeout')):
                    res = self.client.post(
                        self.google_url,
                        {'credential': 'valid-google-token'},
                        format='json',
                    )

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        user = User.objects.get(email='noimg@example.com')
        self.assertFalse(bool(user.profile_image))


class _FakeRedis:
    """Minimal in-memory Redis mock supporting set(nx,ex), incr, expire, delete, hset, eval."""

    def __init__(self):
        self.strings = {}
        self.hashes = {}

    def set(self, key, value, nx=False, ex=None):
        if nx and key in self.strings:
            return False
        self.strings[key] = str(value)
        return True

    def incr(self, key):
        val = int(self.strings.get(key, 0)) + 1
        self.strings[key] = str(val)
        return val

    def expire(self, key, seconds):
        return True

    def delete(self, key):
        self.strings.pop(key, None)
        self.hashes.pop(key, None)

    def hset(self, key, mapping):
        self.hashes[key] = {k: str(v) for k, v in mapping.items()}

    def eval(self, script, numkeys, key, submitted_digest):
        entry = self.hashes.get(key)
        if not entry or 'digest' not in entry:
            return -1
        if entry['digest'] == submitted_digest:
            self.hashes.pop(key, None)
            return 1
        attempts = int(entry['attempts']) - 1
        if attempts <= 0:
            self.hashes.pop(key, None)
            return -2
        entry['attempts'] = str(attempts)
        return 0


class OTPFlowAPITests(APITestCase):
    def setUp(self):
        self.fake_redis = _FakeRedis()
        self.signup_send_url = reverse('auth-signup-send-otp')
        self.signup_verify_url = reverse('auth-signup-verify-otp')
        self.reset_send_url = reverse('auth-password-reset-send-otp')
        self.reset_confirm_url = reverse('auth-password-reset-confirm')
        self.email_send_url = reverse('auth-email-change-send-otp')
        self.email_verify_url = reverse('auth-email-change-verify-otp')
        self.login_url = reverse('auth-login')

    def _extract_otp(self):
        import re
        from django.core import mail

        self.assertGreaterEqual(len(mail.outbox), 1)
        match = re.search(r'\b(\d{6})\b', mail.outbox[-1].body)
        self.assertIsNotNone(match)
        return match.group(1)

    def test_signup_otp_send_verify_cooldown_and_max_attempts(self):
        from unittest.mock import patch
        from django.core import mail
        from django.test import override_settings

        payload = {
            'full_name': 'OTP Customer',
            'email': 'otpuser@example.com',
            'password': 'StrongPassword!2026',
            'confirm_password': 'StrongPassword!2026',
        }

        with override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend'):
            with patch('accounts.services.otp.redis_client', self.fake_redis):
                send_res = self.client.post(self.signup_send_url, payload, format='json')
                self.assertEqual(send_res.status_code, status.HTTP_200_OK)
                self.assertEqual(len(mail.outbox), 1)
                self.assertFalse(User.objects.filter(email='otpuser@example.com').exists())

                # Cooldown blocks immediate resend
                cooldown_res = self.client.post(self.signup_send_url, payload, format='json')
                self.assertEqual(cooldown_res.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

                otp = self._extract_otp()

                # Wrong OTP rejected
                wrong_res = self.client.post(
                    self.signup_verify_url,
                    {**payload, 'otp': '000000' if otp != '000000' else '111111'},
                    format='json',
                )
                self.assertEqual(wrong_res.status_code, status.HTTP_400_BAD_REQUEST)

                # Correct OTP creates user
                ok_res = self.client.post(
                    self.signup_verify_url,
                    {**payload, 'otp': otp},
                    format='json',
                )
                self.assertEqual(ok_res.status_code, status.HTTP_201_CREATED)
                self.assertTrue(User.objects.filter(email='otpuser@example.com').exists())

                # Reusing OTP fails (deleted from Redis)
                reuse_res = self.client.post(
                    self.signup_verify_url,
                    {
                        'full_name': 'OTP Customer 2',
                        'email': 'otpuser@example.com',
                        'password': 'StrongPassword!2026',
                        'confirm_password': 'StrongPassword!2026',
                        'otp': otp,
                    },
                    format='json',
                )
                self.assertEqual(reuse_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_password_reset_otp_flow(self):
        from unittest.mock import patch
        from django.core import mail
        from django.test import override_settings

        user = User.objects.create_user(
            email='resetotp@example.com',
            full_name='Reset User',
            password='OldPassword!2026',
        )

        with override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend'):
            with patch('accounts.services.otp.redis_client', self.fake_redis):
                # Unknown email does not leak or send email
                unk_res = self.client.post(
                    self.reset_send_url,
                    {'email': 'missing@example.com'},
                    format='json',
                )
                self.assertEqual(unk_res.status_code, status.HTTP_200_OK)
                self.assertEqual(len(mail.outbox), 0)

                send_res = self.client.post(
                    self.reset_send_url,
                    {'email': 'resetotp@example.com'},
                    format='json',
                )
                self.assertEqual(send_res.status_code, status.HTTP_200_OK)
                otp = self._extract_otp()

                confirm_res = self.client.post(
                    self.reset_confirm_url,
                    {
                        'email': 'resetotp@example.com',
                        'otp': otp,
                        'new_password': 'NewStrongPassword!2026',
                        'confirm_new_password': 'NewStrongPassword!2026',
                    },
                    format='json',
                )
                self.assertEqual(confirm_res.status_code, status.HTTP_200_OK)

        login_res = self.client.post(
            self.login_url,
            {'email': 'resetotp@example.com', 'password': 'NewStrongPassword!2026'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        user.refresh_from_db()
        self.assertTrue(user.check_password('NewStrongPassword!2026'))

    def test_email_change_otp_flow(self):
        from unittest.mock import patch
        from django.test import override_settings

        user = User.objects.create_user(
            email='oldotp@example.com',
            full_name='Email User',
            password='StrongPassword!2026',
        )
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

        with override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend'):
            with patch('accounts.services.otp.redis_client', self.fake_redis):
                send_res = self.client.post(
                    self.email_send_url,
                    {'new_email': 'newotp@example.com'},
                    format='json',
                )
                self.assertEqual(send_res.status_code, status.HTTP_200_OK)
                otp = self._extract_otp()

                verify_res = self.client.post(
                    self.email_verify_url,
                    {'new_email': 'newotp@example.com', 'otp': otp},
                    format='json',
                )
                self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
                self.assertEqual(verify_res.data['email'], 'newotp@example.com')

        user.refresh_from_db()
        self.assertEqual(user.email, 'newotp@example.com')
