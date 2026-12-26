from django.urls import path

from devauth.views import DevLoginView, DevRefreshView

urlpatterns = [
    path('login/', DevLoginView.as_view(), name='devauth-login'),
    path('refresh/', DevRefreshView.as_view(), name='devauth-refresh'),
]
