import { api } from '../api/apiClient.js';
import { iniciarPanel, escaparHTML, formatearFechaHora, dibujarPaginacion } from './panelAdmin.js';

const REGISTROS_POR_PAGINA = 10;

const ESTILOS_ACCION = {
  LOGIN: { texto: 'Inicio de sesión', clase: 'bg-info-subtle text-info-emphasis', icono: 'bi-box-arrow-in-right' },
  REGISTRO: { texto: 'Registro', clase: 'bg-primary-subtle text-primary-emphasis', icono: 'bi-person-plus' },
  COMPRA_CONFIRMADA: { texto: 'Compra', clase: 'bg-success-subtle text-success-emphasis', icono: 'bi-bag-check' },
  COMPRA: { texto: 'Compra', clase: 'bg-success-subtle text-success-emphasis', icono: 'bi-bag-check' },
  CREAR: { texto: 'Creación', clase: 'bg-success-subtle text-success-emphasis', icono: 'bi-plus-circle' },
  ACTUALIZAR: { texto: 'Actualización', clase: 'bg-warning-subtle text-warning-emphasis', icono: 'bi-pencil' },
  ELIMINAR: { texto: 'Eliminación', clase: 'bg-danger-subtle text-danger-emphasis', icono: 'bi-trash' },
  CAMBIO_ESTADO_PEDIDO: { texto: 'Cambio de estado', clase: 'bg-primary-subtle text-primary-emphasis', icono: 'bi-truck' },
  EXPORTAR_PDF: { texto: 'Reporte PDF', clase: 'bg-secondary-subtle text-secondary-emphasis', icono: 'bi-file-earmark-pdf' },
  EXPORTAR_EXCEL: { texto: 'Reporte Excel', clase: 'bg-secondary-subtle text-secondary-emphasis', icono: 'bi-file-earmark-excel' },
};

const usuario = iniciarPanel({ paginaActiva: 'bitacora', rolesPermitidos: ['ADMIN'] });

const alertaBitacora = document.getElementById('alertaBitacora');
const tablaBitacora = document.getElementById('tablaBitacora');
const buscarBitacora = document.getElementById('buscarBitacora');
const filtroAccion = document.getElementById('filtroAccion');
const fechaDesde = document.getElementById('fechaDesde');
const fechaHasta = document.getElementById('fechaHasta');
const errorFechas = document.getElementById('errorFechas');
const textoConteo = document.getElementById('textoConteo');
const paginacion = document.getElementById('paginacion');
const btnActualizar = document.getElementById('btnActualizar');

let registros = [];
let paginaActual = 1;

function estiloAccion(accion) {
  return ESTILOS_ACCION[accion] || { texto: accion, clase: 'bg-light text-secondary border', icono: 'bi-dot' };
}

function fechaLocal(fecha) {
  const valor = new Date(fecha);
  const mes = String(valor.getMonth() + 1).padStart(2, '0');
  const dia = String(valor.getDate()).padStart(2, '0');
  return `${valor.getFullYear()}-${mes}-${dia}`;
}

function llenarFiltroAcciones() {
  const seleccionada = filtroAccion.value;
  const acciones = [...new Set(registros.map((registro) => registro.accion))].sort();
  filtroAccion.innerHTML = '<option value="">Todas las acciones</option>'
    + acciones.map((accion) => `<option value="${escaparHTML(accion)}">${escaparHTML(estiloAccion(accion).texto)}</option>`).join('');
  if (acciones.includes(seleccionada)) filtroAccion.value = seleccionada;
}

function actualizarIndicadores() {
  const hoy = fechaLocal(new Date());
  document.getElementById('kpiRegistros').textContent = registros.length;
  document.getElementById('kpiLoginsHoy').textContent = registros.filter(
    (registro) => registro.accion === 'LOGIN' && fechaLocal(registro.fecha) === hoy
  ).length;
  document.getElementById('kpiCompras').textContent = registros.filter((registro) => registro.accion.startsWith('COMPRA')).length;
  document.getElementById('kpiUsuarios').textContent = new Set(registros.map((registro) => registro.email).filter(Boolean)).size;
}

function fechasValidas() {
  if (fechaDesde.value && fechaHasta.value && fechaDesde.value > fechaHasta.value) {
    errorFechas.textContent = 'La fecha "Desde" no puede ser mayor que la fecha "Hasta".';
    fechaDesde.classList.add('is-invalid');
    fechaHasta.classList.add('is-invalid');
    return false;
  }
  errorFechas.textContent = '';
  fechaDesde.classList.remove('is-invalid');
  fechaHasta.classList.remove('is-invalid');
  return true;
}

function registrosFiltrados() {
  const texto = buscarBitacora.value.trim().toLowerCase();
  return registros.filter((registro) => {
    const dia = fechaLocal(registro.fecha);
    const coincideTexto = !texto
      || String(registro.usuario || '').toLowerCase().includes(texto)
      || String(registro.email || '').toLowerCase().includes(texto)
      || String(registro.descripcion || '').toLowerCase().includes(texto);
    const coincideAccion = !filtroAccion.value || registro.accion === filtroAccion.value;
    const coincideDesde = !fechaDesde.value || dia >= fechaDesde.value;
    const coincideHasta = !fechaHasta.value || dia <= fechaHasta.value;
    return coincideTexto && coincideAccion && coincideDesde && coincideHasta;
  });
}

function dibujarTabla() {
  if (!fechasValidas()) {
    tablaBitacora.innerHTML = '<tr><td colspan="5" class="text-center text-secondary py-4">Corrige el rango de fechas para ver los registros.</td></tr>';
    textoConteo.textContent = '';
    paginacion.classList.add('d-none');
    return;
  }

  const filtrados = registrosFiltrados();
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / REGISTROS_POR_PAGINA));
  paginaActual = Math.min(paginaActual, totalPaginas);
  const inicio = (paginaActual - 1) * REGISTROS_POR_PAGINA;
  const visibles = filtrados.slice(inicio, inicio + REGISTROS_POR_PAGINA);

  if (visibles.length === 0) {
    tablaBitacora.innerHTML = '<tr><td colspan="5" class="text-center text-secondary py-4">No hay registros que coincidan con los filtros.</td></tr>';
  } else {
    tablaBitacora.innerHTML = visibles.map((registro) => {
      const estilo = estiloAccion(registro.accion);
      const mostrarCorreo = registro.email && registro.usuario !== registro.email;
      return `
        <tr>
          <td class="small text-nowrap">${formatearFechaHora(registro.fecha)}</td>
          <td>
            <p class="fw-medium small mb-0">${escaparHTML(registro.usuario || 'Sistema')}</p>
            ${mostrarCorreo ? `<p class="text-secondary small mb-0">${escaparHTML(registro.email)}</p>` : ''}
          </td>
          <td><span class="badge ${estilo.clase}"><i class="bi ${estilo.icono}"></i> ${escaparHTML(estilo.texto)}</span></td>
          <td><code class="small">${escaparHTML(registro.tabla_afectada || '—')}</code></td>
          <td class="small">${escaparHTML(registro.descripcion || '')}</td>
        </tr>
      `;
    }).join('');
  }

  textoConteo.textContent = `Mostrando ${visibles.length} de ${filtrados.length} registros (últimos ${registros.length} del sistema)`;
  dibujarPaginacion(paginacion, paginaActual, totalPaginas);
}

async function cargarBitacora() {
  btnActualizar.disabled = true;
  alertaBitacora.className = 'alert d-none';

  try {
    const datos = await api.get('/bitacora');
    registros = datos.bitacora || [];
    llenarFiltroAcciones();
    actualizarIndicadores();
    dibujarTabla();
  } catch (error) {
    tablaBitacora.innerHTML = '';
    alertaBitacora.className = 'alert alert-danger';
    alertaBitacora.textContent = error.message;
  } finally {
    btnActualizar.disabled = false;
  }
}

[buscarBitacora, filtroAccion, fechaDesde, fechaHasta].forEach((control) => {
  control.addEventListener('input', () => {
    paginaActual = 1;
    dibujarTabla();
  });
});

document.getElementById('btnLimpiar').addEventListener('click', () => {
  buscarBitacora.value = '';
  filtroAccion.value = '';
  fechaDesde.value = '';
  fechaHasta.value = '';
  paginaActual = 1;
  dibujarTabla();
});

paginacion.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-pagina]');
  if (!boton || boton.parentElement.classList.contains('disabled')) return;
  paginaActual = Number(boton.dataset.pagina);
  dibujarTabla();
});

btnActualizar.addEventListener('click', cargarBitacora);

if (usuario) {
  cargarBitacora();
}