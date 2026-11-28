from rest_framework import serializers

from .models import Album


class AlbumSerializer(serializers.ModelSerializer):
    class Meta:
        model = Album
        fields = "__all__"

    def to_internal_value(self, data):
        data = data.copy() if hasattr(data, "copy") else dict(data)
        if "Artista" in data and "artista" not in data:
            data["artista"] = data["Artista"]
        elif "Banda" in data and "artista" not in data:
            data["artista"] = data["Banda"]
        return super().to_internal_value(data)
