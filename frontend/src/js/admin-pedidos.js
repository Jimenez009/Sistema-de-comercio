
import { api } from '../api/apiClient.js';
import { iniciarPanel, escaparHTML } from './panelAdmin.js';

const usuario = iniciarPanel({
  paginaActiva: 'pedidos',
  rolesPermitidos: ['ADMIN', 'GESTOR']
});

const tabla = document.getElementById('listaPedidos');
const alerta = document.getElementById('alertaPedidos');
const buscador = document.getElementById('buscarPedido');
const totalPedidos = document.getElementById('totalPedidos');

let pedidos = [];

function mostrarAlerta(mensaje, tipo = 'danger') {
  alerta.className = `alert alert-${tipo}`;
  alerta.textContent = mensaje;
}

function moneda(valor) {
  return Number(valor || 0).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD'
  });
}

function formatoFecha(fecha) {
  if (!fecha) return 'No disponible';

  const fechaValida = new Date(fecha);

  if (Number.isNaN(fechaValida.getTime())) return 'No disponible';

  return fechaValida.toLocaleDateString('es-HN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function estadoBadge(estado) {
  const valor = String(estado || 'SIN ESTADO').toUpperCase();

  const clases = {
    PAGADO: 'text-bg-success',
    PENDIENTE: 'text-bg-warning',
    CANCELADO: 'text-bg-danger',
    ENVIADO: 'text-bg-info',
    ENTREGADO: 'text-bg-primary'
  };

  return `<span class="badge ${clases[valor] || 'text-bg-secondary'}">
    ${escaparHTML(valor)}
  </span>`;
}

function dibujarPedidos(lista) {
  totalPedidos.textContent = `${lista.length} pedido(s)`;

  if (lista.length === 0) {
    tabla.innerHTML = `
      <tr>
        <td colspan="6" class="text-center text-secondary py-4">
          No se encontraron pedidos.
        </td>
      </tr>
    `;
    return;
  }

  tabla.innerHTML = lista.map(pedido => `
    <tr>
      <td class="fw-semibold">#${escaparHTML(pedido.id_pedido)}</td>
      <td>${escaparHTML(pedido.cliente_nombre || 'Cliente')}</td>
      <td>${formatoFecha(
        pedido.fecha_pedido || pedido.fecha || pedido.creado_en
      )}</td>
      <td class="fw-semibold">${moneda(pedido.total)}</td>
      <td>${estadoBadge(pedido.estado)}</td>
      <td>
        ${escaparHTML(pedido.metodo_pago || 'No disponible')}
      </td>
    </tr>
  `).join('');
}

function filtrarPedidos() {
  const texto = buscador.value.trim().toLowerCase();

  const filtrados = pedidos.filter(pedido =>
    String(pedido.id_pedido || '').toLowerCase().includes(texto) ||
    String(pedido.cliente_nombre || '').toLowerCase().includes(texto) ||
    String(pedido.estado || '').toLowerCase().includes(texto)
  );

  dibujarPedidos(filtrados);
}

async function cargarPedidos() {
  try {
    tabla.innerHTML = `
      <tr>
        <td colspan="6" class="text-center py-4">
          Cargando pedidos...
        </td>
      </tr>
    `;

    const respuesta = await api.get('/pedidos');

    pedidos = respuesta.pedidos || [];

    filtrarPedidos();
  } catch (error) {
    tabla.innerHTML = `
      <tr>
        <td colspan="6" class="text-center text-danger py-4">
          No se pudieron cargar los pedidos.
        </td>
      </tr>
    `;

    mostrarAlerta(error.message);
  }
}

buscador.addEventListener('input', filtrarPedidos);

if (usuario) {
  cargarPedidos();
}
