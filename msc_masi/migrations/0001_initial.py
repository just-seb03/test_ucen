from django.db import migrations, models

class Migration(migrations.Migration):

    initial = True

    dependencies = [
    ]

    operations = [
        migrations.CreateModel(
            name='Album',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('album', models.CharField(max_length=200)),
                ('artista', models.CharField(max_length=200)),
                ('fecha_lanzamiento', models.DateField()),
                ('puntuacion', models.DecimalField(decimal_places=1, max_digits=3)),
            ],
        ),
    ]