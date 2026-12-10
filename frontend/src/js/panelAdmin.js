import '../css/panel-admin.css';
import { obtenerToken, obtenerUsuario, cerrarSesion } from '../api/apiClient.js';

const OPCIONES_MENU = [
  { id: 'inicio', texto: 'Inicio', icono: 'bi-speedometer2', enlace: '/admin.html', roles: ['ADMIN', 'GESTOR'] },
  { id: 'productos', texto: 'Productos', icono: 'bi-box-seam', enlace: '/admin-productos.html', roles: ['ADMIN', 'GESTOR'] },
  { id: 'categorias', texto: 'Categorías', icono: 'bi-tags', enlace: '/admin-categorias.html', roles: ['ADMIN', 'GESTOR'] },
  { id: 'pedidos', texto: 'Pedidos', icono: 'bi-receipt', enlace: '/admin-pedidos.html', roles: ['ADMIN', 'GESTOR'] },
  { id: 'cupones', texto: 'Cupones', icono: 'bi-ticket-perforated', enlace: '/admin-cupones.html', roles: ['ADMIN', 'GESTOR'] },
  { id: 'usuarios', texto: 'Usuarios', icono: 'bi-people', enlace: '/admin-usuarios.html', roles: ['ADMIN'] },
  { id: 'bitacora', texto: 'Bitácora', icono: 'bi-journal-text', enlace: '/admin-bitacora.html', roles: ['ADMIN'] },
];

const NOMBRES_ROL = { ADMIN: 'Administrador', GESTOR: 'Gestor', CLIENTE: 'Cliente' };

function salir() {
  cerrarSesion();
  window.location.href = '/login.html';
}

function dibujarBarraLateral(usuario, paginaActiva) {
  const barra = document.getElementById('barraLateral');

  const enlaces = OPCIONES_MENU.filter((opcion) => opcion.roles.includes(usuario.rol))
    .map((opcion) => {
      const activo = opcion.id === paginaActiva;
      return `
        <a class="nav-link ${activo ? 'activo' : ''}" href="${opcion.enlace}" ${activo ? 'aria-current="page"' : ''}>
          <i class="bi ${opcion.icono}"></i> ${opcion.texto}
        </a>
      `;
    })
    .join('');

  barra.innerHTML = `
    <div class="offcanvas-header">
      <a href="/admin.html" class="marca"><i class="bi bi-cart3"></i> ShopEase</a>
      <button type="button" class="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#barraLateral" aria-label="Cerrar menú"></button>
    </div>
    <div class="offcanvas-body d-flex flex-column w-100 p-0">
      <a href="/admin.html" class="marca mb-4 px-2 d-none d-lg-flex"><i class="bi bi-cart3"></i> ShopEase</a>
      <p class="etiqueta-menu text-uppercase fw-semibold px-2 mb-2">Administración</p>
      <nav class="nav flex-column gap-1">${enlaces}</nav>
      <div class="pie-menu mt-auto pt-3 d-flex flex-column gap-1">
        <a class="nav-link" href="/index.html"><i class="bi bi-shop"></i> Ver tienda</a>
        <button type="button" class="nav-link border-0 bg-transparent text-start w-100" data-accion="salir">
          <i class="bi bi-box-arrow-right"></i> Cerrar sesión
        </button>
      </div>
    </div>
  `;
}

export function iniciarPanel({ paginaActiva, rolesPermitidos = ['ADMIN', 'GESTOR'] }) {
  const usuario = obtenerUsuario();

  if (!obtenerToken() || !usuario) {
    window.location.href = '/login.html';
    return null;
  }

  if (!rolesPermitidos.includes(usuario.rol)) {
    window.location.href = usuario.rol === 'CLIENTE' ? '/index.html' : '/admin.html';
    return null;
  }

  dibujarBarraLateral(usuario, paginaActiva);

  const nombreAdmin = document.getElementById('nombreAdmin');
  const rolAdmin = document.getElementById('rolAdmin');
  if (nombreAdmin) nombreAdmin.textContent = usuario.nombre;
  if (rolAdmin) rolAdmin.textContent = NOMBRES_ROL[usuario.rol] || usuario.rol;

  document.querySelectorAll('[data-accion="salir"]').forEach((boton) => {
    boton.addEventListener('click', salir);
  });

  return usuario;
}

export function formatearFechaHora(fecha) {
  return new Date(fecha).toLocaleString('es-HN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function escaparHTML(texto) {
  return String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function dibujarPaginacion(contenedor, paginaActual, totalPaginas) {
  contenedor.classList.toggle('d-none', totalPaginas <= 1);
  if (totalPaginas <= 1) return;

  const botones = [
    `<li class="page-item ${paginaActual === 1 ? 'disabled' : ''}"><button class="page-link" data-pagina="${paginaActual - 1}" aria-label="Anterior">&laquo;</button></li>`,
  ];
  for (let pagina = 1; pagina <= totalPaginas; pagina += 1) {
    botones.push(`<li class="page-item ${pagina === paginaActual ? 'active' : ''}"><button class="page-link" data-pagina="${pagina}">${pagina}</button></li>`);
  }
  botones.push(`<li class="page-item ${paginaActual === totalPaginas ? 'disabled' : ''}"><button class="page-link" data-pagina="${paginaActual + 1}" aria-label="Siguiente">&raquo;</button></li>`);

  contenedor.querySelector('ul').innerHTML = botones.join('');
}