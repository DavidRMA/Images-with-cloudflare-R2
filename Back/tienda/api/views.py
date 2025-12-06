from django.shortcuts import render

# Create your views here.
import requests
import json
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from django.conf import settings
from .models import Producto
from .serializer import ProductoSerializer
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import JSONParser
from tienda.serviceCloudflare.R2Service import generar_url_firmada, generar_url_firmada_files
import uuid
from rest_framework import status
from tienda.serviceCloudflare.R2Client import s3



class ProductoViewSet(viewsets.ModelViewSet):
    queryset = Producto.objects.all()
    serializer_class = ProductoSerializer
    
    @action(detail=False, methods=['post'], url_path='crear-producto')
    def crear_producto(self, request):
        data = request.data.copy()
        # construir la URL completa de la imagen
        image_path = data.pop("image_path", None)

        if image_path:
            # crear la URL usando tu dominio público del bucket
            full_url = f"{settings.R2_BUCKET_PATH}/{image_path}"
            data["image_r2"] = full_url
        
        # construir la URL completa del archivo
        archivo_path = data.pop("archivo_path", None)
        if archivo_path:
            full_url_archivo = f"{settings.R2_BUCKET_FILES_PATH}/{archivo_path}"
            data["file_r2"] = full_url_archivo

        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response({"message": "Producto creado correctamente", "data": serializer.data}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['delete'], url_path='imagen')
    def eliminar_imagen(self, request, pk):
        producto = self.get_object()

        if not producto.image_r2:
            return Response({"message": "Producto no tiene imagen"}, status=status.HTTP_400_BAD_REQUEST)

        # extraer solo el nombre del archivo
        file_path = producto.image_r2.split("/")[-1]

        try:
            s3.delete_object(Bucket=settings.R2_BUCKET_NAME, Key=file_path)
        except Exception as e:
            return Response({"error": f"No se pudo eliminar la imagen en R2: {str(e)}"},
                            status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # actualizar producto 
        producto.image_r2 = None
        producto.save()
        return Response({"message": "imagen eliminada correctamente"}, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['delete'], url_path='archivo')
    def eliminar_archivo(self, request, pk):
        producto = self.get_object()

        if not producto.file_r2:
            return Response({"message": "Producto no tiene archivo"}, status=status.HTTP_400_BAD_REQUEST)

        # extraer solo el nombre del archivo
        file_path = producto.file_r2.split("/")[-1]

        try:
            s3.delete_object(Bucket=settings.R2_BUCKET_FILES_NAME, Key=file_path)
        except Exception as e:
            return Response({"error": f"No se pudo eliminar el archivo en R2: {str(e)}"},
                            status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # actualizar producto 
        producto.file_r2 = None
        producto.save()
        return Response({"message": "Archivo eliminado correctamente"}, status=status.HTTP_200_OK)
        
    @action(detail=False, methods=['get'], url_path='listar-imagenes')
    def listar_imagenes(self, request):
        try:
            response = s3.list_objects_v2(Bucket=settings.R2_BUCKET_NAME)
            archivos = [obj['Key'] for obj in response.get('Contents', [])]
            # Construir URLs públicas
            urls = [f"{settings.R2_BUCKET_PATH}/{key}" for key in archivos]
            return Response(urls)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class GenerarURLR2ViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['post'], url_path='generar-url')
    def generarUrlImg(self, request):   
        extension = request.data.get("extension", "jpg")
        nombre_archivo = f"{uuid.uuid4()}.{extension}"
        content_type = request.data.get("content_type")
        
        url_firmada = generar_url_firmada(nombre_archivo, content_type)

        return Response({
            "message": "URL firmada generada correctamente",
            "upload_url": url_firmada, #url que usara el front para subir la img a cloudflare R2
            "file_path": nombre_archivo #nombre del archivo en el bucket
        })
        
    @action(detail=False, methods=['post'], url_path='generar-url-files')
    def generarUrlFiles(self, request):   
        extension = request.data.get("extension", "pdf")
        nombre_archivo = f"{uuid.uuid4()}.{extension}"
        content_type = request.data.get("content_type")
        
        url_firmada = generar_url_firmada_files(nombre_archivo, content_type)

        return Response({
            "message": "URL firmada generada correctamente",
            "upload_url": url_firmada, #url que usara el front para subir la img a cloudflare R2
            "file_path": nombre_archivo #nombre del archivo en el bucket
        })
        