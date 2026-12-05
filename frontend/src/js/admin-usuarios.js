import bootstrap from 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { api } from '../api/apiClient.js';
import { iniciarPanel, escaparHTML, dibujarPaginacion } from './panelAdmin.js';

const USUARIOS_POR_PAGINA = 8;

const ROLES = {
  ADMIN: { nombre: 'Administrador', badge: 'text-bg-danger', avatar: 'bg-danger-subtle text-danger' },
  GESTOR: { nombre: 'Gestor', badge: 'text-bg-warning', avatar: 'bg-warning-subtle text-warning-emphasis' },
  CLIENTE: { nombre: 'Cliente', badge: 'text-bg-success', avatar: 'bg-success-subtle text-success' },
};

const PERMISOS = [
  { modulo: 'Seguridad', texto: 'Iniciar sesión y ver su perfil', roles: ['ADMIN', 'GESTOR', 'CLIENTE'] },
  { modulo: 'Catálogo', texto: 'Ver el catálogo de productos', roles: ['ADMIN', 'GESTOR', 'CLIENTE'] },
  { modulo: 'Catálogo', texto: 'Crear y editar productos', roles: ['ADMIN', 'GESTOR'] },
  { modulo: 'Catálogo', texto: 'Eliminar productos', roles: ['ADMIN'] },
  { modulo: 'Catálogo', texto: 'Crear, editar y eliminar categorías', roles: ['ADMIN', 'GESTOR'] },
  { modulo: 'Compras', texto: 'Usar el carrito y comprar', roles: ['CLIENTE'] },
  { modulo: 'Compras', texto: 'Ver el historial de sus pedidos', roles: ['CLIENTE'] },
  { modulo: 'Pedidos', texto: 'Ver todos los pedidos', roles: ['ADMIN', 'GESTOR'] },
  { modulo: 'Cupones', texto: 'Ver y crear cupones', roles: ['ADMIN', 'GESTOR'] },
  { modulo: 'Dashboard', texto: 'Ver el panel de indicadores', roles: ['ADMIN', 'GESTOR'] },
  { modulo: 'Reportes', texto: 'Descargar reportes en PDF y Excel', roles: ['ADMIN'] },
  { modulo: 'Usuarios', texto: 'Ver usuarios y permisos', roles: ['ADMIN'] },
  { modulo: 'Bitácora', texto: 'Ver la bitácora de actividades', roles: ['ADMIN'] },
];

const usuario = iniciarPanel({ paginaActiva: 'usuarios', rolesPermitidos: ['ADMIN'] });

const alertaUsuarios = document.getElementById('alertaUsuarios');
const tablaUsuarios = document.getElementById('tablaUsuarios');
const tablaPermisos = document.getElementById('tablaPermisos');
const buscarUsuario = document.getElementById('buscarUsuario');
const filtroRol = document.getElementById('filtroRol');
const filtroEstado = document.getElementById('filtroEstado');
const textoConteo = document.getElementById('textoConteo');
const paginacion = document.getElementById('paginacion');
const modalPermisos = new bootstrap.Modal(document.getElementById('modalPermisos'));

let usuarios = [];
let paginaActual = 1;

function nombreCompleto(registro) {
  const nombre = [registro.nombre, registro.apellido].filter(Boolean).join(' ').trim();
  return nombre || 'Sin datos personales';
}

function iniciales(registro) {
  const base = [registro.nombre, registro.apellido].filter(Boolean).join(' ').trim() || registro.email;
  return base
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');
}

function icono(permitido) {
  return permitido
    ? '<i class="bi bi-check-circle-fill text-success" aria-label="Permitido"></i>'
    : '<i class="bi bi-x-circle text-secondary opacity-50" aria-label="No permitido"></i>';
}

function dibujarTablaPermisos() {
  tablaPermisos.innerHTML = PERMISOS.map((permiso) => `
    <tr>
      <td>
        <span class="badge bg-light text-secondary border me-2">${permiso.modulo}</span>${permiso.texto}
      </td>
      <td class="text-center">${icono(permiso.roles.includes('ADMIN'))}</td>
      <td class="text-center">${icono(permiso.roles.includes('GESTOR'))}</td>
      <td class="text-center">${icono(permiso.roles.includes('CLIENTE'))}</td>
    </tr>
  `).join('');
}

function usuariosFiltrados() {
  const texto = buscarUsuario.value.trim().toLowerCase();
  return usuarios.filter((registro) => {
    const coincideTexto = !texto
      || registro.email.toLowerCase().includes(texto)
      || nombreCompleto(registro).toLowerCase().includes(texto);
    const coincideRol = !filtroRol.value || registro.rol === filtroRol.value;
    const coincideEstado = !filtroEstado.value || String(registro.activo) === filtroEstado.value;
    return coincideTexto && coincideRol && coincideEstado;
  });
}

function dibujarTablaUsuarios() {
  const filtrados = usuariosFiltrados();
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / USUARIOS_POR_PAGINA));
  paginaActual = Math.min(paginaActual, totalPaginas);
  const inicio = (paginaActual - 1) * USUARIOS_POR_PAGINA;
  const visibles = filtrados.slice(inicio, inicio + USUARIOS_POR_PAGINA);

  if (visibles.length === 0) {
    tablaUsuarios.innerHTML = '<tr><td colspan="4" class="text-center text-secondary py-4">No hay usuarios que coincidan con la búsqueda.</td></tr>';
  } else {
    tablaUsuarios.innerHTML = visibles.map((registro) => {
      const rol = ROLES[registro.rol] || { nombre: registro.rol, badge: 'text-bg-secondary', avatar: 'bg-secondary-subtle' };
      const esYo = registro.id_usuario === usuario.idUsuario;
      return `
        <tr>
          <td>
            <div class="d-flex align-items-center gap-3">
              <span class="avatar-iniciales ${rol.avatar}">${escaparHTML(iniciales(registro))}</span>
              <div>
                <p class="fw-medium mb-0">${escaparHTML(nombreCompleto(registro))} ${esYo ? '<span class="badge text-bg-light border ms-1">Tú</span>' : ''}</p>
                <p class="text-secondary small mb-0">${escaparHTML(registro.email)}</p>
              </div>
            </div>
          </td>
          <td><span class="badge ${rol.badge}">${rol.nombre}</span></td>
          <td>
            ${registro.activo
              ? '<span class="badge bg-success-subtle text-success-emphasis"><i class="bi bi-circle-fill small"></i> Activo</span>'
              : '<span class="badge bg-secondary-subtle text-secondary-emphasis"><i class="bi bi-circle small"></i> Inactivo</span>'}
          </td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-primary" data-id-usuario="${registro.id_usuario}">
              <i class="bi bi-key"></i> Ver permisos
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  textoConteo.textContent = `Mostrando ${visibles.length} de ${filtrados.length} usuarios`;
  dibujarPaginacion(paginacion, paginaActual, totalPaginas);
}

function actualizarIndicadores() {
  document.getElementById('kpiTotal').textContent = usuarios.length;
  document.getElementById('kpiAdmin').textContent = usuarios.filter((registro) => registro.rol === 'ADMIN').length;
  document.getElementById('kpiGestor').textContent = usuarios.filter((registro) => registro.rol === 'GESTOR').length;
  document.getElementById('kpiCliente').textContent = usuarios.filter((registro) => registro.rol === 'CLIENTE').length;
}

function abrirPermisos(idUsuario) {
  const registro = usuarios.find((item) => item.id_usuario === idUsuario);
  if (!registro) return;
  const rol = ROLES[registro.rol] || { nombre: registro.rol, badge: 'text-bg-secondary' };

  const filas = PERMISOS.map((permiso) => {
    const permitido = permiso.roles.includes(registro.rol);
    return `
      <li class="list-group-item d-flex align-items-center gap-2 ${permitido ? '' : 'text-secondary'}">
        ${icono(permitido)} <span>${permiso.texto}</span>
      </li>
    `;
  }).join('');

  document.getElementById('cuerpoModalPermisos').innerHTML = `
    <div class="d-flex align-items-center gap-3 mb-3">
      <span class="avatar-iniciales ${rol.avatar}">${escaparHTML(iniciales(registro))}</span>
      <div>
        <p class="fw-semibold mb-0">${escaparHTML(nombreCompleto(registro))}</p>
        <p class="text-secondary small mb-0">${escaparHTML(registro.email)} · <span class="badge ${rol.badge}">${rol.nombre}</span></p>
      </div>
    </div>
    ${registro.activo ? '' : '<div class="alert alert-warning small py-2">Esta cuenta está desactivada y no puede iniciar sesión.</div>'}
    <ul class="list-group list-group-flush small">${filas}</ul>
  `;
  modalPermisos.show();
}

tablaUsuarios.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-id-usuario]');
  if (boton) abrirPermisos(Number(boton.dataset.idUsuario));
});

[buscarUsuario, filtroRol, filtroEstado].forEach((control) => {
  control.addEventListener('input', () => {
    paginaActual = 1;
    dibujarTablaUsuarios();
  });
});

paginacion.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-pagina]');
  if (!boton || boton.parentElement.classList.contains('disabled')) return;
  paginaActual = Number(boton.dataset.pagina);
  dibujarTablaUsuarios();
});

async function cargarUsuarios() {
  try {
    const datos = await api.get('/usuarios');
    usuarios = datos.usuarios || [];
    actualizarIndicadores();
    dibujarTablaUsuarios();
  } catch (error) {
    tablaUsuarios.innerHTML = '';
    alertaUsuarios.className = 'alert alert-danger';
    alertaUsuarios.textContent = error.message;
  }
}

if (usuario) {
  dibujarTablaPermisos();
  cargarUsuarios();
}