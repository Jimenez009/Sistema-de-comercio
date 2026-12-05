import { api, obtenerToken, obtenerUsuario, cerrarSesion } from '../api/apiClient.js';

const TASA_IMPUESTO = 0.15;
const CLAVE_CUPON = 'cuponCarrito';

const usuario = obtenerUsuario();

if (!obtenerToken() || !usuario) {
  window.location.href = '/login.html';
} else if (usuario.rol !== 'CLIENTE') {
  window.location.href = '/admin.html';
}

const alertaCarrito = document.getElementById('alertaCarrito');
const cargandoCarrito = document.getElementById('cargandoCarrito');
const carritoVacio = document.getElementById('carritoVacio');
const carritoContenido = document.getElementById('carritoContenido');
const listaCarrito = document.getElementById('listaCarrito');
const cantidadProductos = document.getElementById('cantidadProductos');
const btnVaciar = document.getElementById('btnVaciar');
const inputCupon = document.getElementById('inputCupon');
const btnAplicarCupon = document.getElementById('btnAplicarCupon');
const mensajeCupon = document.getElementById('mensajeCupon');
const textoSubtotal = document.getElementById('subtotal');
const filaDescuento = document.getElementById('filaDescuento');
const etiquetaDescuento = document.getElementById('etiquetaDescuento');
const textoDescuento = document.getElementById('descuento');
const textoImpuesto = document.getElementById('impuesto');
const textoTotal = document.getElementById('total');
const btnProcederPago = document.getElementById('btnProcederPago');
const nombreUsuario = document.getElementById('nombreUsuario');
const btnCerrarSesion = document.getElementById('btnCerrarSesion');

let items = [];
let cupon = leerCupon();

if (usuario) {
  nombreUsuario.textContent = usuario.nombre;
}

function leerCupon() {
  try {
    const guardado = localStorage.getItem(CLAVE_CUPON);
    return guardado ? JSON.parse(guardado) : null;
  } catch {
    return null;
  }
}

function guardarCupon(datos) {
  if (datos) {
    localStorage.setItem(CLAVE_CUPON, JSON.stringify(datos));
  } else {
    localStorage.removeItem(CLAVE_CUPON);
  }
}

function redondear(valor) {
  return Math.round(valor * 100) / 100;
}

function formatearPrecio(valor) {
  return `$${Number(valor).toFixed(2)}`;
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
  alertaCarrito.className = `alert alert-${tipo}`;
  alertaCarrito.textContent = mensaje;
}

function ocultarAlerta() {
  alertaCarrito.className = 'alert d-none';
}

function mostrarMensajeCupon(mensaje, tipo) {
  mensajeCupon.className = `small mb-3 text-${tipo}`;
  mensajeCupon.textContent = mensaje;
}

function calcularTotales() {
  const subtotal = redondear(items.reduce((suma, item) => suma + Number(item.precio) * item.cantidad, 0));
  let descuento = 0;

  if (cupon) {
    const valor = Number(cupon.valor);
    descuento = cupon.tipo_descuento === 'PORCENTAJE' ? redondear((subtotal * valor) / 100) : valor;
    descuento = Math.min(descuento, subtotal);
  }

  const baseImponible = subtotal - descuento;
  const impuesto = redondear(baseImponible * TASA_IMPUESTO);
  const total = redondear(baseImponible + impuesto);

  return { subtotal, descuento, impuesto, total };
}

function hayProblemasDeStock() {
  return items.some((item) => item.cantidad > item.stock);
}

function actualizarResumen() {
  const { subtotal, descuento, impuesto, total } = calcularTotales();

  textoSubtotal.textContent = formatearPrecio(subtotal);
  textoDescuento.textContent = `-${formatearPrecio(descuento)}`;
  textoImpuesto.textContent = formatearPrecio(impuesto);
  textoTotal.textContent = formatearPrecio(total);
  filaDescuento.classList.toggle('d-none', !cupon);

  if (cupon) {
    const detalle = cupon.tipo_descuento === 'PORCENTAJE' ? `${Number(cupon.valor)}%` : 'monto fijo';
    etiquetaDescuento.textContent = `Descuento ${cupon.codigo} (${detalle})`;
    inputCupon.value = cupon.codigo;
    inputCupon.disabled = true;
    btnAplicarCupon.textContent = 'Quitar';
    btnAplicarCupon.className = 'btn btn-outline-danger';
  } else {
    inputCupon.disabled = false;
    btnAplicarCupon.textContent = 'Aplicar';
    btnAplicarCupon.className = 'btn btn-outline-primary';
  }

  btnProcederPago.disabled = hayProblemasDeStock();
}

function crearFilaProducto(item) {
  const precio = Number(item.precio);
  const sinStock = item.cantidad > item.stock;
  const imagen = item.imagen_url
    ? `<img src="${escaparHTML(item.imagen_url)}" alt="${escaparHTML(item.nombre)}">`
    : '<i class="bi bi-image"></i>';

  return `
    <div class="carrito-item d-flex flex-wrap align-items-center gap-3 py-3" data-id-producto="${item.id_producto}">
      <div class="carrito-imagen">${imagen}</div>
      <div class="carrito-info">
        <p class="fw-semibold mb-1">${escaparHTML(item.nombre)}</p>
        <p class="text-secondary small mb-0">${formatearPrecio(precio)} c/u · Disponibles: ${item.stock}</p>
        ${sinStock ? `<p class="text-danger small fw-medium mb-0 mt-1"><i class="bi bi-exclamation-triangle"></i> Solo hay ${item.stock} disponibles. Ajusta la cantidad.</p>` : ''}
      </div>
      <div class="input-group input-group-sm cantidad-grupo">
        <button class="btn btn-outline-secondary" data-accion="restar" ${item.cantidad <= 1 ? 'disabled' : ''} aria-label="Restar una unidad">
          <i class="bi bi-dash"></i>
        </button>
        <input type="text" class="form-control text-center" value="${item.cantidad}" readonly aria-label="Cantidad">
        <button class="btn btn-outline-secondary" data-accion="sumar" ${item.cantidad >= item.stock ? 'disabled' : ''} aria-label="Sumar una unidad">
          <i class="bi bi-plus"></i>
        </button>
      </div>
      <p class="fw-bold mb-0 text-end carrito-subtotal">${formatearPrecio(precio * item.cantidad)}</p>
      <button class="btn btn-link text-danger p-0" data-accion="eliminar" aria-label="Eliminar producto">
        <i class="bi bi-trash fs-5"></i>
      </button>
    </div>
  `;
}

function renderizar() {
  cargandoCarrito.classList.add('d-none');

  const estaVacio = items.length === 0;
  carritoVacio.classList.toggle('d-none', !estaVacio);
  carritoContenido.classList.toggle('d-none', estaVacio);

  if (estaVacio) {
    guardarCupon(null);
    cupon = null;
    return;
  }

  listaCarrito.innerHTML = items.map(crearFilaProducto).join('');
  cantidadProductos.textContent = items.reduce((suma, item) => suma + item.cantidad, 0);

  listaCarrito.querySelectorAll('img').forEach((imagen) => {
    imagen.addEventListener('error', () => {
      imagen.outerHTML = '<i class="bi bi-image"></i>';
    });
  });

  if (hayProblemasDeStock()) {
    mostrarAlerta('Algunos productos ya no tienen suficiente stock. Ajusta las cantidades para continuar.', 'warning');
  }

  actualizarResumen();
}

async function cargarCarrito() {
  try {
    const datos = await api.get('/carrito');
    items = datos.items.map((item) => ({ ...item, cantidad: Number(item.cantidad), stock: Number(item.stock) }));
    renderizar();
  } catch (error) {
    cargandoCarrito.classList.add('d-none');
    mostrarAlerta(error.message, 'danger');
  }
}

function bloquearLista(bloquear) {
  listaCarrito.querySelectorAll('button').forEach((boton) => {
    boton.disabled = bloquear;
  });
  btnVaciar.disabled = bloquear;
}

listaCarrito.addEventListener('click', async (evento) => {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;

  const idProducto = Number(boton.closest('[data-id-producto]').dataset.idProducto);
  const item = items.find((producto) => producto.id_producto === idProducto);
  const accion = boton.dataset.accion;

  ocultarAlerta();
  bloquearLista(true);

  try {
    if (accion === 'sumar') {
      if (item.cantidad + 1 > item.stock) {
        mostrarAlerta(`No hay más unidades disponibles de "${item.nombre}"`, 'warning');
        return;
      }
      await api.put(`/carrito/${idProducto}`, { cantidad: item.cantidad + 1 });
    }

    if (accion === 'restar' && item.cantidad > 1) {
      await api.put(`/carrito/${idProducto}`, { cantidad: item.cantidad - 1 });
    }

    if (accion === 'eliminar') {
      await api.delete(`/carrito/${idProducto}`);
    }

    await cargarCarrito();
  } catch (error) {
    mostrarAlerta(error.message, 'danger');
  } finally {
    bloquearLista(false);
  }
});

btnVaciar.addEventListener('click', async () => {
  if (!confirm('¿Seguro que deseas vaciar el carrito?')) return;

  ocultarAlerta();
  bloquearLista(true);

  try {
    await Promise.all(items.map((item) => api.delete(`/carrito/${item.id_producto}`)));
    await cargarCarrito();
  } catch (error) {
    mostrarAlerta(error.message, 'danger');
    bloquearLista(false);
  }
});

btnAplicarCupon.addEventListener('click', async () => {
  mensajeCupon.textContent = '';

  if (cupon) {
    cupon = null;
    guardarCupon(null);
    inputCupon.value = '';
    actualizarResumen();
    return;
  }

  const codigo = inputCupon.value.trim().toUpperCase();
  if (!codigo) {
    mostrarMensajeCupon('Escribe un código de cupón', 'danger');
    return;
  }

  btnAplicarCupon.disabled = true;

  try {
    const datos = await api.post('/cupones/validar', { codigo });
    cupon = {
      codigo: datos.cupon.codigo,
      tipo_descuento: datos.cupon.tipo_descuento,
      valor: Number(datos.cupon.valor),
    };
    guardarCupon(cupon);
    mostrarMensajeCupon(`Cupón ${cupon.codigo} aplicado correctamente`, 'success');
    actualizarResumen();
  } catch (error) {
    mostrarMensajeCupon(error.message, 'danger');
  } finally {
    btnAplicarCupon.disabled = false;
  }
});

inputCupon.addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter') btnAplicarCupon.click();
});

btnProcederPago.addEventListener('click', () => {
  if (items.length === 0 || hayProblemasDeStock()) return;
  window.location.href = '/checkout.html';
});

btnCerrarSesion.addEventListener('click', () => {
  cerrarSesion();
  guardarCupon(null);
  window.location.href = '/login.html';
});

if (usuario && usuario.rol === 'CLIENTE') {
  cargarCarrito();
}