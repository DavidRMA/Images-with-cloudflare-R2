from django.db import models
from django.conf import settings

class Producto(models.Model):
    nombre = models.CharField(max_length=200)
    descripcion = models.TextField(blank=True)
    image_r2 = models.CharField(max_length=100, unique=True, blank=True, null=True) #Almacena la ruta en r2
    file_r2 = models.CharField(max_length=200, unique=True, blank=True, null=True)
    
    class Meta:
        verbose_name = 'Producto'
        verbose_name_plural = 'Productos'
        ordering = ['id']
    
    def get_image_url(self, variant='public'):
        """
        Obtiene la URL de la imagen en Cloudflare
        
        Variantes disponibles:
        - public: imagen original/completa
        - thumbnail: miniatura (debes crearla en Cloudflare)
        - medium: tamaño medio (debes crearla en Cloudflare)
        """
        return f"{settings.CLOUDFLARE_IMAGE_DELIVERY_URL}/{self.cloudflare_image_id}/{variant}"
    
    def __str__(self):
        return self.nombre