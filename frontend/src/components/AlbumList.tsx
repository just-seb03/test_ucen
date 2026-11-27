import { useEffect, useState } from 'react'
import { API_URL } from '../config'

export interface Album {
  id: number
  album: string
  artista?: string   // msc_masi y msc_seb
  Banda?: string     // msc_cristian
  fecha_lanzamiento: string
  puntuacion: string
}

interface AlbumListProps {
  /** Nombre de la app Django: 'msc_masi', 'msc_seb' o 'msc_cristian' */
  endpoint: string
}

export default function AlbumList({ endpoint }: AlbumListProps) {
  const [albumes, setAlbumes] = useState<Album[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`${API_URL}${endpoint}/albumes/`)
      .then((res) => {
        if (!res.ok) throw new Error(`Error ${res.status}`)
        return res.json()
      })
      .then((data: Album[]) => setAlbumes(data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false))
  }, [endpoint])

  if (cargando) return <p className="album-list-msg">Cargando álbumes...</p>
  if (error) return <p className="album-list-msg">No se pudieron cargar los álbumes ({error})</p>
  if (albumes.length === 0) return <p className="album-list-msg">Aún no hay álbumes.</p>

  return (
    <ul className="album-list">
      {albumes.map((a) => (
        <li key={a.id} className="album-list-item">
          <strong>{a.album}</strong>
          <span> — {a.artista ?? a.Banda}</span>
          <span className="album-list-score"> ⭐ {a.puntuacion}</span>
        </li>
      ))}
    </ul>
  )
}