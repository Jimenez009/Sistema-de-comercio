import { api, obtenerToken, obtenerUsuario, cerrarSesion } from '../api/apiClient.js';

const PEDIDOS_POR_PAGINA = 5;
const PASOS_SEGUIMIENTO = [
  { estado: 'REALIZADO', texto: 'Realizado', icono: 'bi-receipt' },
  { estado: 'PAGADO', texto: 'Pagado', icono: 'bi-credit-card' },
  { estado: 'ENVIADO', texto: 'Enviado', icono: 'bi-truck' },
  { estado: 'ENTREGADO', texto: 'Entregado', icono: 'bi-house-check' },
];
const ESTILOS_ESTADO = {
  PENDIENTE: { clase: 'text-bg-warning', texto: 'Pendiente' },
  PAGADO: { clase: 'text-bg-primary', texto: 'Pagado' },
  ENVIADO: { clase: 'text-bg-info', texto: 'Enviado' },
  ENTREGADO: { clase: 'text-bg-success', texto: 'Entregado' },
  CANCELADO: { clase: 'text-bg-danger', texto: 'Cancelado' },
};
const METODOS_PAGO = {
  TARJETA: { texto: 'Tarjeta', icono: 'bi-credit-card-2-front' },
  TRANSFERENCIA: { texto: 'Transferencia', icono: 'bi-bank' },
  BILLETERA: { texto: 'Billetera digital', icono: 'bi-wallet2' },
};

const usuario = obtenerUsuario();

if (!obtenerToken() || !usuario) {
  window.location.href = '/login.html';
} else if (usuario.rol !== 'CLIENTE') {
  window.location.href = '/admin.html';
}

const alertaPedidos = document.getElementById('alertaPedidos');
const cargandoPedidos = document.getElementById('cargandoPedidos');
const sinPedidos = document.getElementById('sinPedidos');
const sinResultados = document.getElementById('sinResultados');
const listaPedidos = document.getElementById('listaPedidos');
const resumenPedidos = document.getElementById('resumenPedidos');
const filtrosEstado = document.getElementById('filtrosEstado');
const buscarPedido = document.getElementById('buscarPedido');
const paginacion = document.getElementById('paginacion');

let pedidos = [];
let filtroEstado = '';
let textoBusqueda = '';
let paginaActual = 1;
const detallesCargados = new Map();

if (usuario) {
  document.getElementById('nombreUsuario').textContent = usuario.nombre;
}

function formatearPrecio(valor) {
  return `$${Number(valor).toFixed(2)}`;
}

function formatearFecha(fecha) {
  return new Date(fecha).toLocaleString('es-HN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escaparHTML(texto) {
  return String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function mostrarAlerta(mensaje, tipo) {
  alertaPedidos.className = `alert alert-${tipo}`;
  alertaPedidos.textContent = mensaje;
}

function crearSeguimiento(estado) {
  if (estado === 'CANCELADO') {
    return `
      <div class="alert alert-danger d-flex align-items-center gap-2 mb-0 py-2">
        <i class="bi bi-x-circle"></i> Este pedido fue cancelado.
      </div>
    `;
  }

  const indiceEstado = estado === 'PENDIENTE' ? 0 : PASOS_SEGUIMIENTO.findIndex((paso) => paso.estado === estado);
  const progreso = (indiceEstado / (PASOS_SEGUIMIENTO.length - 1)) * 76;

  const pasos = PASOS_SEGUIMIENTO.map((paso, indice) => {
    const clases = ['seguimiento-paso'];
    if (indice <= indiceEstado) clases.push('hecho');
    if (indice === indiceEstado) clases.push('actual');
    return `
      <div class="${clases.join(' ')}">
        <div class="seguimiento-icono"><i class="bi ${paso.icono}"></i></div>
        ${paso.texto}
      </div>
    `;
  }).join('');

  return `
    <div class="seguimiento">
      <div class="seguimiento-progreso" style="width: ${progreso}%;"></div>
      ${pasos}
    </div>
  `;
}

function crearTarjetaPedido(pedido) {
  const estilo = ESTILOS_ESTADO[pedido.estado] || { clase: 'text-bg-secondary', texto: pedido.estado };
  const metodo = METODOS_PAGO[pedido.metodo_pago] || { texto: pedido.metodo_pago || '—', icono: 'bi-cash' };
  const descuento = Number(pedido.descuento);

  return `
    <article class="tarjeta pedido-tarjeta" data-id-pedido="${pedido.id_pedido}">
      <div class="pedido-encabezado p-3 p-md-4 d-flex flex-wrap align-items-center gap-3" role="button" tabindex="0" aria-expanded="false">
        <div class="flex-grow-1">
          <div class="d-flex align-items-center gap-2 mb-1">
            <h2 class="h6 fw-bold mb-0">Pedido #${pedido.id_pedido}</h2>
            <span class="badge ${estilo.clase}">${estilo.texto}</span>
          </div>
          <p class="text-secondary small mb-0">
            <i class="bi bi-calendar3"></i> ${formatearFecha(pedido.fecha_pedido)}
            <span class="mx-1">·</span>
            <i class="bi ${metodo.icono}"></i> ${metodo.texto}
          </p>
        </div>
        <div class="text-end">
          <p class="etiqueta-dato mb-0">Total</p>
          <p class="fw-bold fs-5 mb-0">${formatearPrecio(pedido.total)}</p>
        </div>
        <i class="bi bi-chevron-down text-secondary"></i>
      </div>

      <div class="pedido-detalle p-3 p-md-4 d-none">
        ${crearSeguimiento(pedido.estado)}

        <div class="productos-pedido mt-4 d-none">
          <h3 class="h6 fw-bold mb-2">Productos</h3>
          <div class="lista-productos-pedido"></div>
        </div>

        <div class="row g-4 mt-1">
          <div class="col-md-6">
            <h3 class="h6 fw-bold mb-2">Envío y pago</h3>
            <p class="etiqueta-dato mb-0">Dirección de envío</p>
            <p class="small mb-2">${escaparHTML(pedido.direccion_envio)}</p>
            <p class="etiqueta-dato mb-0">Método de pago</p>
            <p class="small mb-2"><i class="bi ${metodo.icono}"></i> ${metodo.texto}</p>
            <p class="etiqueta-dato mb-0">Referencia de la transacción</p>
            <p class="small mb-0 text-break">${escaparHTML(pedido.referencia_transaccion || '—')}</p>
          </div>
          <div class="col-md-6">
            <h3 class="h6 fw-bold mb-2">Resumen</h3>
            <div class="d-flex justify-content-between small mb-1">
              <span class="text-secondary">Subtotal</span><span>${formatearPrecio(pedido.subtotal)}</span>
            </div>
            ${descuento > 0 ? `
            <div class="d-flex justify-content-between small mb-1 text-success">
              <span>Descuento por cupón</span><span>-${formatearPrecio(descuento)}</span>
            </div>` : ''}
            <div class="d-flex justify-content-between small mb-1">
              <span class="text-secondary">ISV (15%)</span><span>${formatearPrecio(pedido.impuesto)}</span>
            </div>
            <div class="d-flex justify-content-between small mb-1">
              <span class="text-secondary">Envío</span><span class="text-success">Gratis</span>
            </div>
            <div class="d-flex justify-content-between fw-bold border-top pt-2 mt-2">
              <span>Total pagado</span><span>${formatearPrecio(pedido.total)}</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  `;
}

function pedidosFiltrados() {
  return pedidos.filter((pedido) => {
    const coincideEstado = !filtroEstado || pedido.estado === filtroEstado;
    const coincideBusqueda = !textoBusqueda || String(pedido.id_pedido).includes(textoBusqueda);
    return coincideEstado && coincideBusqueda;
  });
}

function actualizarResumen() {
  const activos = pedidos.filter((pedido) => pedido.estado !== 'CANCELADO');
  document.getElementById('totalPedidos').textContent = pedidos.length;
  document.getElementById('pedidosEnProceso').textContent = pedidos.filter((pedido) =>
    ['PENDIENTE', 'PAGADO', 'ENVIADO'].includes(pedido.estado)
  ).length;
  document.getElementById('pedidosEntregados').textContent = pedidos.filter((pedido) => pedido.estado === 'ENTREGADO').length;
  document.getElementById('totalInvertido').textContent = formatearPrecio(
    activos.reduce((suma, pedido) => suma + Number(pedido.total), 0)
  );
}

function renderizarPaginacion(totalPaginas) {
  paginacion.classList.toggle('d-none', totalPaginas <= 1);
  if (totalPaginas <= 1) return;

  const botones = [];
  botones.push(`<li class="page-item ${paginaActual === 1 ? 'disabled' : ''}"><button class="page-link" data-pagina="${paginaActual - 1}" aria-label="Anterior">&laquo;</button></li>`);
  for (let pagina = 1; pagina <= totalPaginas; pagina += 1) {
    botones.push(`<li class="page-item ${pagina === paginaActual ? 'active' : ''}"><button class="page-link" data-pagina="${pagina}">${pagina}</button></li>`);
  }
  botones.push(`<li class="page-item ${paginaActual === totalPaginas ? 'disabled' : ''}"><button class="page-link" data-pagina="${paginaActual + 1}" aria-label="Siguiente">&raquo;</button></li>`);
  paginacion.querySelector('ul').innerHTML = botones.join('');
}

function renderizarLista() {
  const filtrados = pedidosFiltrados();
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / PEDIDOS_POR_PAGINA));
  paginaActual = Math.min(paginaActual, totalPaginas);

  const inicio = (paginaActual - 1) * PEDIDOS_POR_PAGINA;
  const visibles = filtrados.slice(inicio, inicio + PEDIDOS_POR_PAGINA);

  sinResultados.classList.toggle('d-none', filtrados.length > 0);
  listaPedidos.innerHTML = visibles.map(crearTarjetaPedido).join('');
  renderizarPaginacion(totalPaginas);
}

function renderizarProductos(tarjeta, items) {
  const contenedor = tarjeta.querySelector('.lista-productos-pedido');
  contenedor.innerHTML = items
    .map((item) => {
      const imagen = item.imagen_url
        ? `<img src="${escaparHTML(item.imagen_url)}" alt="${escaparHTML(item.nombre)}">`
        : '<i class="bi bi-image"></i>';
      return `
        <div class="d-flex align-items-center gap-3 py-2">
          <div class="detalle-item-imagen">${imagen}</div>
          <div class="flex-grow-1 small">
            <p class="fw-medium mb-0">${escaparHTML(item.nombre)}</p>
            <p class="text-secondary mb-0">${item.cantidad} × ${formatearPrecio(item.precio_unitario)}</p>
          </div>
          <span class="fw-semibold small">${formatearPrecio(item.subtotal)}</span>
        </div>
      `;
    })
    .join('');

  contenedor.querySelectorAll('img').forEach((imagen) => {
    imagen.addEventListener('error', () => {
      imagen.outerHTML = '<i class="bi bi-image"></i>';
    });
  });
  tarjeta.querySelector('.productos-pedido').classList.remove('d-none');
}

async function cargarProductosDelPedido(tarjeta, idPedido) {
  if (!detallesCargados.has(idPedido)) {
    try {
      const detalle = await api.get(`/pedidos/${idPedido}`);
      detallesCargados.set(idPedido, Array.isArray(detalle?.items) ? detalle.items : null);
    } catch {
      detallesCargados.set(idPedido, null);
    }
  }

  const items = detallesCargados.get(idPedido);
  if (items && items.length > 0) {
    renderizarProductos(tarjeta, items);
  }
}

function alternarDetalle(encabezado) {
  const tarjeta = encabezado.closest('[data-id-pedido]');
  const detalle = tarjeta.querySelector('.pedido-detalle');
  const abrir = detalle.classList.contains('d-none');

  detalle.classList.toggle('d-none', !abrir);
  encabezado.setAttribute('aria-expanded', String(abrir));

  if (abrir) {
    cargarProductosDelPedido(tarjeta, Number(tarjeta.dataset.idPedido));
  }
}

listaPedidos.addEventListener('click', (evento) => {
  const encabezado = evento.target.closest('.pedido-encabezado');
  if (encabezado) alternarDetalle(encabezado);
});

listaPedidos.addEventListener('keydown', (evento) => {
  const encabezado = evento.target.closest('.pedido-encabezado');
  if (encabezado && (evento.key === 'Enter' || evento.key === ' ')) {
    evento.preventDefault();
    alternarDetalle(encabezado);
  }
});

filtrosEstado.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-estado]');
  if (!boton) return;

  filtroEstado = boton.dataset.estado;
  paginaActual = 1;
  filtrosEstado.querySelectorAll('[data-estado]').forEach((opcion) => {
    const activo = opcion === boton;
    opcion.classList.toggle('btn-primary', activo);
    opcion.classList.toggle('btn-outline-secondary', !activo);
  });
  renderizarLista();
});

buscarPedido.addEventListener('input', () => {
  buscarPedido.value = buscarPedido.value.replace(/\D/g, '');
  textoBusqueda = buscarPedido.value;
  paginaActual = 1;
  renderizarLista();
});

paginacion.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-pagina]');
  if (!boton || boton.parentElement.classList.contains('disabled')) return;
  paginaActual = Number(boton.dataset.pagina);
  renderizarLista();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.getElementById('btnCerrarSesion').addEventListener('click', () => {
  cerrarSesion();
  localStorage.removeItem('cuponCarrito');
  window.location.href = '/login.html';
});

async function cargarPedidos() {
  try {
    const datos = await api.get('/pedidos/mis-pedidos');
    pedidos = datos.pedidos || [];
    cargandoPedidos.classList.add('d-none');

    if (pedidos.length === 0) {
      sinPedidos.classList.remove('d-none');
      return;
    }

    resumenPedidos.classList.remove('d-none');
    filtrosEstado.classList.remove('d-none');
    actualizarResumen();
    renderizarLista();
  } catch (error) {
    cargandoPedidos.classList.add('d-none');
    mostrarAlerta(error.message, 'danger');
  }
}

if (usuario && usuario.rol === 'CLIENTE') {
  cargarPedidos();
}