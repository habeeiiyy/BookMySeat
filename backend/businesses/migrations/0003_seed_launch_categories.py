from django.db import migrations

LAUNCH_CATEGORIES = [
    'Salon',
    'Spa & Wellness',
    'Barbershop / Grooming',
    'Nail & Lash Studio',
    'Makeup & Bridal',
    'Tattoo & Piercing',
]


def seed_launch_categories(apps, schema_editor):
    BusinessCategory = apps.get_model('businesses', 'BusinessCategory')
    for name in LAUNCH_CATEGORIES:
        category, _ = BusinessCategory.objects.get_or_create(
            name=name,
            defaults={'is_active': True, 'is_launch': True},
        )
        if not category.is_active or not category.is_launch:
            category.is_active = True
            category.is_launch = True
            category.save(update_fields=['is_active', 'is_launch'])


class Migration(migrations.Migration):

    dependencies = [
        ('businesses', '0002_alter_business_category_alter_business_description_and_more'),
    ]

    operations = [
        migrations.RunPython(seed_launch_categories, migrations.RunPython.noop),
    ]
