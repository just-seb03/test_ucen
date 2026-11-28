import { render, screen } from '@testing-library/react'
import AlbumList from './AlbumList'

// config.ts usa import.meta.env (propio de Vite) y Jest no lo entiende:
// lo reemplazamos por un valor fijo.
jest.mock('../config', () => ({ API_URL: 'http://api.test/' }))

const albumesFalsos = [
  { id: 1, album: 'Anything', artista: 'Adrianne Lenker', fecha_lanzamiento: '2020-10-23', puntuacion: '4.8' },
  { id: 2, album: 'Definitely Maybe', Banda: 'Oasis', fecha_lanzamiento: '1994-08-29', puntuacion: '5.0' },
]

// Las tres apps Django que usa el frontend (una por perfil)
const endpoints = ['msc_masi', 'msc_seb', 'msc_cristian']

beforeEach(() => {
  globalThis.fetch = jest.fn(() =>
    Promise.resolve({ ok: true, json: () => Promise.resolve(albumesFalsos) }),
  ) as jest.Mock
})

describe.each(endpoints)('AlbumList con endpoint "%s"', (endpoint) => {
  test('renderiza sin errores y muestra el estado de carga', async () => {
    render(<AlbumList endpoint={endpoint} />)
    expect(screen.getByText(/cargando álbumes/i)).toBeInTheDocument()
    // Esperamos a que termine el fetch para no dejar actualizaciones pendientes
    expect(await screen.findByText('Anything')).toBeInTheDocument()
  })

  test('muestra los álbumes traídos de la API', async () => {
    render(<AlbumList endpoint={endpoint} />)

    expect(await screen.findByText('Anything')).toBeInTheDocument()
    expect(screen.getByText(/Adrianne Lenker/)).toBeInTheDocument()  // campo "artista"
    expect(screen.getByText(/Oasis/)).toBeInTheDocument()            // campo "Banda"
    expect(globalThis.fetch).toHaveBeenCalledWith(`http://api.test/${endpoint}/albumes/`)
  })

  test('muestra un mensaje si la API falla', async () => {
    globalThis.fetch = jest.fn(() => Promise.resolve({ ok: false, status: 500 })) as jest.Mock
    render(<AlbumList endpoint={endpoint} />)
    expect(await screen.findByText(/no se pudieron cargar/i)).toBeInTheDocument()
  })
})
