const API_URL = 'http://localhost:3000/api';

export function obtenerToken() {
  return localStorage.getItem('token');
}

export function obtenerUsuario() {
  const usuario = localStorage.getItem('usuario');
  return usuario ? JSON.parse(usuario) : null;
}

export function guardarSesion(token, usuario) {
  localStorage.setItem('token', token);
  localStorage.setItem('usuario', JSON.stringify(usuario));
}

export function cerrarSesion() {
  localStorage.removeItem('token');
  localStorage.removeItem('usuario');
}

async function apiFetch(ruta, opciones = {}) {
  const token = obtenerToken();
  const headers = { 'Content-Type': 'application/json', ...opciones.headers };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(`${API_URL}${ruta}`, { ...opciones, headers });
  const datos = await respuesta.json().catch(() => ({}));

  if (respuesta.status === 401 && token) {
    cerrarSesion();
    window.location.href = '/login.html';
    return;
  }

  if (!respuesta.ok) {
    throw new Error(datos.error || 'Ocurrió un error en la petición');
  }

  return datos;
}

export const api = {
  get: (ruta) => apiFetch(ruta),
  post: (ruta, body) => apiFetch(ruta, { method: 'POST', body: JSON.stringify(body) }),
  put: (ruta, body) => apiFetch(ruta, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (ruta) => apiFetch(ruta, { method: 'DELETE' }),
};

export async function descargarArchivo(ruta, nombreArchivo) {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    headers: { Authorization: `Bearer ${obtenerToken()}` },
  });

  if (!respuesta.ok) {
    throw new Error('No se pudo descargar el archivo');
  }

  const blob = await respuesta.blob();
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = nombreArchivo;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}