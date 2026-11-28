from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from .models import Album


class AlbumModelTest(TestCase):
    def test_str_devuelve_nombre_del_album(self):
        album = Album.objects.create(
            album="Siames",
            artista="Siames",
            fecha_lanzamiento="2016-05-20",
            puntuacion=4.5,
        )
        self.assertEqual(str(album), "Siames")


class AlbumAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        # La migración 0002 carga 3 álbumes iniciales; partimos de una tabla
        # vacía para que los conteos de la prueba sean predecibles.
        Album.objects.all().delete()
        Album.objects.create(album="Anything", artista="Adrianne Lenker",
                             fecha_lanzamiento="2020-10-23", puntuacion=4.8)
        Album.objects.create(album="Selfless", artista="The Strokes",
                             fecha_lanzamiento="2020-04-10", puntuacion=4.6)

    def test_get_lista_devuelve_200_y_cantidad_correcta(self):
        response = self.client.get("/msc_masi/albumes/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_post_crea_album(self):
        response = self.client.post("/msc_masi/albumes/", {
            "album": "Yours & mine",
            "artista": "Zimmer90",
            "fecha_lanzamiento": "2023-01-01",
            "puntuacion": "4.2",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Album.objects.count(), 3)