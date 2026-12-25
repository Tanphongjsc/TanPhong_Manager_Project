from django.urls import path, include
from . import views

app_name = "lich_lam_viec"
urlpatterns = [
     # 1. NHÓM: QUẢN LÝ LỊCH LÀM VIỆC
    # -- Lịch làm việc
    path('thiet-ke-lich/ca-lam-viec/', views.view_ca_lam_viec, name='thiet_ke_ca'),
    path('thiet-ke-lich/ca-lam-viec/create/', views.view_ca_lam_viec_create, name='thiet_ke_ca_create'),
    path('thiet-ke-lich/ca-lam-viec/<int:pk>/update/', views.view_ca_lam_viec_update, name='thiet_ke_ca_update'),
    path('thiet-ke-lich/lich-lam-viec/', views.view_lich_lam_viec, name='thiet_ke_lich'),
    path('thiet-ke-lich/lich-lam-viec/create/', views.view_lich_lam_viec_create, name='thiet_ke_lich_create'),
    path('thiet-ke-lich/lich-lam-viec/<int:pk>/update/', views.view_lich_lam_viec_update, name='thiet_ke_lich_update'),
    path('thiet-ke-lich/tong-hop/', views.view_tong_hop_lich, name='tong_hop_lich'),

    # -- Lịch nghỉ
    path('thiet-ke-nghi/lich-nghi/', views.view_lich_nghi, name='thiet_ke_lich_nghi'),
    path('thiet-ke-nghi/lich-nghi/create/', views.view_lich_nghi_create, name='lich_nghi_create'),
    path('thiet-ke-nghi/lich-nghi/<int:pk>/update/', views.view_lich_nghi_update, name='lich_nghi_update'),
    path('thiet-ke-nghi/quy-nghi/', views.view_quy_nghi, name='thiet_ke_quy_nghi'),
    path('thiet-ke-nghi/tong-hop/', views.view_tong_hop_nghi, name='tong_hop_nghi'),

    #API CA LAM VIEC 
    path('api/ca-lam-viec/list/', views.api_calamviec_list, name='api_calamviec_list'),
    path('api/ca-lam-viec/detail/<int:pk>/', views.api_calamviec_detail, name='api_calamviec_detail'),
    path('api/ca-lam-viec/create/', views.api_calamviec_create, name='api_calamviec_create'),
    path('api/ca-lam-viec/<int:pk>/update/', views.api_calamviec_update, name='api_calamviec_update'),
    path('api/ca-lam-viec/<int:pk>/delete/', views.api_calamviec_delete, name='api_calamviec_delete'),

    #API LICH LAM VIEC
    path('api/lich-lam-viec/list/', views.api_lichlamviec_list, name='api_lichlamviec_list'),
    path('api/lich-lam-viec/options/', views.api_lichlamviec_options, name='api_lichlamviec_options'),
    path('api/lich-lam-viec/tong-hop/', views.api_tong_hop_lichlamviec, name='api_tong_hop_lichlamviec'),
    path('api/check-conflicts/', views.api_check_schedule_conflicts, name='api_check_schedule_conflicts'),
    path('api/lich-lam-viec/create/', views.api_lichlamviec_create, name='api_lichlamviec_create'),
    path('api/lich-lam-viec/<int:pk>/update/', views.api_lichlamviec_update, name='api_lichlamviec_update'),
    path('api/lich-lam-viec/<int:pk>/delete/', views.api_lichlamviec_delete, name='api_lichlamviec_delete'),
    path('api/lich-lam-viec/<int:pk>/detail/', views.api_lichlamviec_detail, name='api_lichlamviec_detail'),
    path('api/validate-employee-selection/', views.api_validate_employee_selection, name='api_validate_employee_selection'),
    # Thêm vào urlpatterns
    path('api/cron/generate-next-month/', views.api_generate_next_month_schedules, name='api_cron_generate_next_month'),
    # Không đặt dưới api/: SessionExpiredMiddleware chặn mọi URL có /api/ khi chưa đăng nhập
    path('cron/generate-next-month/', views.cron_generate_next_month_schedules, name='cron_generate_next_month'),

    # API LỊCH NGHỈ
    path('api/lich-nghi/list/', views.api_lichnghi_list, name='api_lichnghi_list'),
    path('api/lich-nghi/create/', views.api_lichnghi_create, name='api_lichnghi_create'),
    path('api/lich-nghi/<int:pk>/detail/', views.api_lichnghi_detail, name='api_lichnghi_detail'),
    path('api/lich-nghi/<int:pk>/update/', views.api_lichnghi_update, name='api_lichnghi_update'),
    path('api/lich-nghi/<int:pk>/delete/', views.api_lichnghi_delete, name='api_lichnghi_delete'),
    path('api/lich-nghi/<int:pk>/toggle-status/', views.api_lichnghi_toggle_status, name='api_lichnghi_toggle_status'),
    path('api/lich-nghi/bulk-delete/', views.api_lichnghi_bulk_delete, name='api_lichnghi_bulk_delete'),
    path('api/lich-nghi/templates/', views.api_lichnghi_templates, name='api_lichnghi_templates'),
]
