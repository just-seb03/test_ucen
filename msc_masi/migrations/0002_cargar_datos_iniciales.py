from django.db import migrations

def cargar_datos_iniciales(apps, schema_editor):
    Album = apps.get_model("msc_masi", "Album")
    albumes = [
        {
            "album": "BE NOT AFRAID",
            "artista": "Polyphia",
            "fecha_lanzamiento": '2024-10-23',
            "puntuacion": "4.9",
        },
        {
            "album": "Collide With The Sky",
            "artista": "Pierce The Veil",
            "fecha_lanzamiento": '2012-07-17',
            "puntuacion": "4.8",
        },
        {
            "album": "Absolution",
            "artista": "Muse",
            "fecha_lanzamiento": '2003-09-15',
            "puntuacion": "4.7",
        },
    ]

    manager = Album.objects.using(schema_editor.connection.alias)
    for datos in albumes:
        manager.get_or_create(album=datos["album"], defaults=datos)


def revertir_datos_iniciales(apps, schema_editor):
    Album = apps.get_model("msc_masi", "Album")
    Album.objects.using(schema_editor.connection.alias).filter(
        album__in=["BE NOT AFRAID", "Collide With The Sky", "Absolution"]
    ).delete()

class Migration(migrations.Migration):

    dependencies = [
        ('msc_masi', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(cargar_datos_iniciales, revertir_datos_iniciales),
    ]
