// URL base de la API Django. Siempre termina en "/".

export const API_URL: string = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000/'
).replace(/\/?$/, '/')