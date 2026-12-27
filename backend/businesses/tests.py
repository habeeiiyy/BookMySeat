from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from .models import Business, BusinessCategory

User = get_user_model()


class BusinessCategoryModelTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='cat_admin',
            email='cat_admin@example.com',
            password='StrongPassword!2026',
            role=User.Role.ADMIN,
        )

    def test_category_defaults_and_str(self):
        category = BusinessCategory.objects.create(name='Salon')

        self.assertEqual(str(category), 'Salon')
        self.assertTrue(category.is_active)
        self.assertFalse(category.is_launch)
        self.assertIsNone(category.approved_by)
        self.assertIsNone(category.approved_at)

    def test_category_approval_fields(self):
        now = timezone.now()
        category = BusinessCategory.objects.create(
            name='Barbershop',
            is_launch=True,
            approved_by=self.admin,
            approved_at=now,
        )

        self.assertTrue(category.is_launch)
        self.assertEqual(category.approved_by, self.admin)
        self.assertEqual(category.approved_at, now)
        self.assertIn(category, self.admin.approved_categories.all())


class BusinessModelTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username='biz_owner',
            email='biz_owner@example.com',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.category = BusinessCategory.objects.create(name='Spa & Wellness')

    def test_business_defaults_and_str(self):
        business = Business.objects.create(
            owner=self.owner,
            category=self.category,
            name='Studio One',
            description='Wellness and massage studio.',
            address='12 Main Street',
            city='Kochi',
        )

        self.assertEqual(business.status, Business.Status.DRAFT)
        self.assertIsNone(business.rejection_reason)
        self.assertFalse(business.supports_home_service)
        self.assertFalse(business.requires_deposit)
        self.assertTrue(business.is_active)
        self.assertIsNotNone(business.created_at)
        self.assertEqual(str(business), 'Studio One (Kochi)')

    def test_owner_can_own_multiple_businesses(self):
        Business.objects.create(
            owner=self.owner,
            category=self.category,
            name='Studio One',
            description='First studio.',
            address='12 Main Street',
            city='Kochi',
        )
        Business.objects.create(
            owner=self.owner,
            category=self.category,
            name='Studio Two',
            description='Second studio.',
            address='45 Park Road',
            city='Thrissur',
        )

        self.assertEqual(self.owner.businesses.count(), 2)
        self.assertEqual(self.category.businesses.count(), 2)

    def test_business_status_choices(self):
        expected_statuses = {'draft', 'pending', 'approved', 'rejected'}
        actual_statuses = {choice[0] for choice in Business.Status.choices}
        self.assertEqual(actual_statuses, expected_statuses)

        business = Business.objects.create(
            owner=self.owner,
            category=self.category,
            name='Studio Rejected',
            description='Studio pending review.',
            address='99 Lake View',
            city='Calicut',
            status=Business.Status.REJECTED,
            rejection_reason='Incomplete address details.',
        )
        self.assertEqual(business.status, Business.Status.REJECTED)
        self.assertEqual(business.rejection_reason, 'Incomplete address details.')

    def test_nullable_category_and_description_match_diagram(self):
        business = Business.objects.create(
            owner=self.owner,
            category=None,
            name='Pending Category Studio',
            description=None,
            address='77 Hill View',
            city='Palakkad',
        )
        self.assertIsNone(business.category)
        self.assertIsNone(business.description)
