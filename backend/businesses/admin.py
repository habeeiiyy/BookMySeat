from django.contrib import admin

from .models import Business, BusinessCategory


@admin.register(BusinessCategory)
class BusinessCategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'is_active', 'is_launch', 'approved_by', 'approved_at')
    list_filter = ('is_active', 'is_launch')
    search_fields = ('name',)


@admin.register(Business)
class BusinessAdmin(admin.ModelAdmin):
    list_display = ('name', 'owner', 'category', 'city', 'status', 'is_active', 'created_at')
    list_filter = (
        'status',
        'is_active',
        'supports_home_service',
        'requires_deposit',
        'category',
        'city',
    )
    search_fields = ('name', 'city', 'owner__full_name', 'owner__email')
