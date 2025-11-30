from django.urls import path, include
from rest_framework.routers import DefaultRouter
from api.views import ProductoViewSet, GenerarURLR2ViewSet

router = DefaultRouter()
router.register(r'productos', ProductoViewSet, basename='productos')
router.register(r'urlfirmada', GenerarURLR2ViewSet, basename='urlfirmada')

urlpatterns = [
    path('', include(router.urls)),
]