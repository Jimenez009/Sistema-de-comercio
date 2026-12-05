import { api, obtenerToken, obtenerUsuario } from '../api/apiClient.js';

const TASA_IMPUESTO = 0.15;
const CLAVE_CUPON = 'cuponCarrito';
const NOMBRES_METODO = { TARJETA: 'Tarjeta', TRANSFERENCIA: 'Transferencia bancaria', BILLETERA: 'Billetera digital' };

const usuario = obtenerUsuario();

if (!obtenerToken() || !usuario) {
  window.location.href = '/login.html';
} else if (usuario.rol !== 'CLIENTE') {
  window.location.href = '/admin.html';
}

const cargandoCheckout = document.getElementById('cargandoCheckout');
const vistaCheckout = document.getElementById('vistaCheckout');
const vistaExito = document.getElementById('vistaExito');
const alertaCheckout = document.getElementById('alertaCheckout');
const formCheckout = document.getElementById('formCheckout');
const listaResumen = document.getElementById('listaResumen');
const textoDireccionRegistrada = document.getElementById('textoDireccionRegistrada');
const grupoOtraDireccion = document.getElementById('grupoOtraDireccion');
const inputDireccion = document.getElementById('inputDireccion');
const btnConfirmar = document.getElementById('btnConfirmar');
const textoConfirmar = document.getElementById('textoConfirmar');
const spinnerConfirmar = document.getElementById('spinnerConfirmar');
const marcaTarjeta = document.getElementById('marcaTarjeta');
const etiquetaBilleteraCuenta = document.getElementById('etiquetaBilleteraCuenta');

const campos = {
  tarjetaTitular: document.getElementById('tarjetaTitular'),
  tarjetaNumero: document.getElementById('tarjetaNumero'),
  tarjetaVencimiento: document.getElementById('tarjetaVencimiento'),
  tarjetaCvv: document.getElementById('tarjetaCvv'),
  transferenciaBanco: document.getElementById('transferenciaBanco'),
  transferenciaComprobante: document.getElementById('transferenciaComprobante'),
  billeteraProveedor: document.getElementById('billeteraProveedor'),
  billeteraCuenta: document.getElementById('billeteraCuenta'),
};

const paneles = {
  TARJETA: document.getElementById('panelTarjeta'),
  TRANSFERENCIA: document.getElementById('panelTransferencia'),
  BILLETERA: document.getElementById('panelBilletera'),
};

let items = [];
let cupon = leerCupon();
let direccionRegistrada = '';

function leerCupon() {
  try {
    const guardado = localStorage.getItem(CLAVE_CUPON);
    return guardado ? JSON.parse(guardado) : null;
  } catch {
    return null;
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
  alertaCheckout.className = `alert alert-${tipo}`;
  alertaCheckout.textContent = mensaje;
  alertaCheckout.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function ocultarAlerta() {
  alertaCheckout.className = 'alert d-none';
}

function metodoSeleccionado() {
  return formCheckout.querySelector('input[name="metodoPago"]:checked').value;
}

function usaOtraDireccion() {
  return formCheckout.querySelector('input[name="tipoDireccion"]:checked').value === 'otra';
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
  return { subtotal, descuento, impuesto, total: redondear(baseImponible + impuesto) };
}

function renderizarResumen() {
  listaResumen.innerHTML = items
    .map((item) => {
      const imagen = item.imagen_url
        ? `<img src="${escaparHTML(item.imagen_url)}" alt="${escaparHTML(item.nombre)}">`
        : '<i class="bi bi-image"></i>';
      return `
        <div class="d-flex align-items-center gap-3 py-2">
          <div class="resumen-item-imagen">${imagen}</div>
          <div class="flex-grow-1 small">
            <p class="fw-medium mb-0">${escaparHTML(item.nombre)}</p>
            <p class="text-secondary mb-0">Cantidad: ${item.cantidad}</p>
          </div>
          <span class="fw-semibold small">${formatearPrecio(Number(item.precio) * item.cantidad)}</span>
        </div>
      `;
    })
    .join('');

  listaResumen.querySelectorAll('img').forEach((imagen) => {
    imagen.addEventListener('error', () => {
      imagen.outerHTML = '<i class="bi bi-image"></i>';
    });
  });

  const { subtotal, descuento, impuesto, total } = calcularTotales();
  document.getElementById('subtotal').textContent = formatearPrecio(subtotal);
  document.getElementById('descuento').textContent = `-${formatearPrecio(descuento)}`;
  document.getElementById('impuesto').textContent = formatearPrecio(impuesto);
  document.getElementById('total').textContent = formatearPrecio(total);
  document.getElementById('filaDescuento').classList.toggle('d-none', !cupon);

  if (cupon) {
    const detalle = cupon.tipo_descuento === 'PORCENTAJE' ? `${Number(cupon.valor)}%` : 'monto fijo';
    document.getElementById('etiquetaDescuento').textContent = `Descuento ${cupon.codigo} (${detalle})`;
  }
}

function marcarError(campo, mensaje) {
  campo.classList.add('is-invalid');
  campo.parentElement.querySelector('.invalid-feedback').textContent = mensaje;
}

function limpiarErrores() {
  formCheckout.querySelectorAll('.is-invalid').forEach((campo) => campo.classList.remove('is-invalid'));
}

function numeroTarjetaValido(numero) {
  if (!/^\d{13,19}$/.test(numero)) return false;
  let suma = 0;
  let duplicar = false;
  for (let i = numero.length - 1; i >= 0; i -= 1) {
    let digito = Number(numero[i]);
    if (duplicar) {
      digito *= 2;
      if (digito > 9) digito -= 9;
    }
    suma += digito;
    duplicar = !duplicar;
  }
  return suma % 10 === 0;
}

function detectarMarca(numero) {
  if (/^4/.test(numero)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(numero)) return 'Mastercard';
  if (/^3[47]/.test(numero)) return 'Amex';
  return '';
}

function vencimientoValido(texto) {
  const coincide = /^(\d{2})\/(\d{2})$/.exec(texto);
  if (!coincide) return false;
  const mes = Number(coincide[1]);
  const anio = 2000 + Number(coincide[2]);
  if (mes < 1 || mes > 12) return false;
  const hoy = new Date();
  return anio > hoy.getFullYear() || (anio === hoy.getFullYear() && mes >= hoy.getMonth() + 1);
}

function validarFormulario() {
  limpiarErrores();
  let valido = true;

  if (usaOtraDireccion()) {
    const direccion = inputDireccion.value.trim();
    if (direccion.length < 10) {
      marcarError(inputDireccion, 'Escribe una dirección completa (mínimo 10 caracteres)');
      valido = false;
    }
  }

  const metodo = metodoSeleccionado();

  if (metodo === 'TARJETA') {
    const titular = campos.tarjetaTitular.value.trim();
    const numero = campos.tarjetaNumero.value.replace(/\s/g, '');
    const cvv = campos.tarjetaCvv.value.trim();

    if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]{5,60}$/.test(titular)) {
      marcarError(campos.tarjetaTitular, 'Escribe el nombre completo del titular (solo letras)');
      valido = false;
    }
    if (!numeroTarjetaValido(numero)) {
      marcarError(campos.tarjetaNumero, 'El número de tarjeta no es válido');
      valido = false;
    }
    if (!vencimientoValido(campos.tarjetaVencimiento.value.trim())) {
      marcarError(campos.tarjetaVencimiento, 'Fecha inválida o tarjeta vencida');
      valido = false;
    }
    if (!/^\d{3,4}$/.test(cvv)) {
      marcarError(campos.tarjetaCvv, 'El CVV debe tener 3 o 4 dígitos');
      valido = false;
    }
  }

  if (metodo === 'TRANSFERENCIA') {
    if (!campos.transferenciaBanco.value) {
      marcarError(campos.transferenciaBanco, 'Selecciona tu banco');
      valido = false;
    }
    if (!/^\d{6,20}$/.test(campos.transferenciaComprobante.value.trim())) {
      marcarError(campos.transferenciaComprobante, 'El comprobante debe tener entre 6 y 20 dígitos');
      valido = false;
    }
  }

  if (metodo === 'BILLETERA') {
    const proveedor = campos.billeteraProveedor.value;
    const cuenta = campos.billeteraCuenta.value.trim();

    if (!proveedor) {
      marcarError(campos.billeteraProveedor, 'Selecciona tu billetera');
      valido = false;
    } else if (proveedor === 'Tigo Money' && !/^[389]\d{3}-?\d{4}$/.test(cuenta)) {
      marcarError(campos.billeteraCuenta, 'Escribe un número de 8 dígitos (ej. 9999-0000)');
      valido = false;
    } else if (proveedor === 'PayPal' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cuenta)) {
      marcarError(campos.billeteraCuenta, 'Escribe el correo de tu cuenta PayPal');
      valido = false;
    }
  }

  return valido;
}

function cambiarEstadoBoton(cargando) {
  btnConfirmar.disabled = cargando;
  textoConfirmar.classList.toggle('d-none', cargando);
  spinnerConfirmar.classList.toggle('d-none', !cargando);
}

function mostrarExito(pedido, referencia, metodo) {
  vistaCheckout.classList.add('d-none');
  vistaExito.classList.remove('d-none');
  document.getElementById('enlaceVolver').classList.add('d-none');
  document.getElementById('pasoPago').className = 'paso completado';
  document.getElementById('pasoPago').querySelector('.paso-numero').innerHTML = '<i class="bi bi-check"></i>';
  document.getElementById('pasoConfirmacion').className = 'paso actual';

  document.getElementById('exitoPedido').textContent = `#${pedido.id_pedido}`;
  document.getElementById('exitoEstado').textContent = pedido.estado;
  document.getElementById('exitoMetodo').textContent = NOMBRES_METODO[metodo];
  document.getElementById('exitoReferencia').textContent = referencia || '—';
  document.getElementById('exitoDireccion').textContent = pedido.direccion_envio;
  document.getElementById('exitoTotal').textContent = formatearPrecio(pedido.total);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

formCheckout.querySelectorAll('input[name="metodoPago"]').forEach((opcion) => {
  opcion.addEventListener('change', () => {
    limpiarErrores();
    Object.entries(paneles).forEach(([metodo, panel]) => {
      panel.classList.toggle('d-none', metodo !== opcion.value);
    });
  });
});

formCheckout.querySelectorAll('input[name="tipoDireccion"]').forEach((opcion) => {
  opcion.addEventListener('change', () => {
    grupoOtraDireccion.classList.toggle('d-none', !usaOtraDireccion());
    if (usaOtraDireccion()) inputDireccion.focus();
  });
});

campos.tarjetaNumero.addEventListener('input', () => {
  const numero = campos.tarjetaNumero.value.replace(/\D/g, '').slice(0, 16);
  campos.tarjetaNumero.value = numero.replace(/(\d{4})(?=\d)/g, '$1 ');
  const marca = detectarMarca(numero);
  marcaTarjeta.innerHTML = marca
    ? `<span class="small fw-semibold">${marca}</span>`
    : '<i class="bi bi-credit-card"></i>';
});

campos.tarjetaVencimiento.addEventListener('input', () => {
  const digitos = campos.tarjetaVencimiento.value.replace(/\D/g, '').slice(0, 4);
  campos.tarjetaVencimiento.value = digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos;
});

campos.tarjetaCvv.addEventListener('input', () => {
  campos.tarjetaCvv.value = campos.tarjetaCvv.value.replace(/\D/g, '').slice(0, 4);
});

campos.transferenciaComprobante.addEventListener('input', () => {
  campos.transferenciaComprobante.value = campos.transferenciaComprobante.value.replace(/\D/g, '').slice(0, 20);
});

campos.billeteraProveedor.addEventListener('change', () => {
  const esTigo = campos.billeteraProveedor.value === 'Tigo Money';
  etiquetaBilleteraCuenta.textContent = esTigo ? 'Número de teléfono' : 'Correo de la cuenta';
  campos.billeteraCuenta.placeholder = esTigo ? '9999-0000' : 'correo@ejemplo.com';
  campos.billeteraCuenta.inputMode = esTigo ? 'numeric' : 'email';
});

formCheckout.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  ocultarAlerta();

  if (!validarFormulario()) {
    mostrarAlerta('Revisa los campos marcados en rojo', 'danger');
    return;
  }

  const metodo = metodoSeleccionado();
  const cuerpo = { metodo_pago: metodo };
  if (cupon) cuerpo.codigo_cupon = cupon.codigo;
  if (usaOtraDireccion()) cuerpo.direccion_envio = inputDireccion.value.trim();

  cambiarEstadoBoton(true);

  try {
    const { pedido } = await api.post('/pedidos', cuerpo);
    localStorage.removeItem(CLAVE_CUPON);

    let referencia = '';
    try {
      const { pedidos } = await api.get('/pedidos/mis-pedidos');
      const registrado = pedidos.find((p) => p.id_pedido === pedido.id_pedido);
      referencia = registrado ? registrado.referencia_transaccion : '';
    } catch {
      referencia = '';
    }

    mostrarExito(pedido, referencia, metodo);
  } catch (error) {
    mostrarAlerta(error.message, 'danger');
    cambiarEstadoBoton(false);
  }
});

async function validarCuponGuardado() {
  if (!cupon) return;
  try {
    const { cupon: vigente } = await api.post('/cupones/validar', { codigo: cupon.codigo });
    cupon = { codigo: vigente.codigo, tipo_descuento: vigente.tipo_descuento, valor: Number(vigente.valor) };
  } catch {
    mostrarAlerta(`El cupón ${cupon.codigo} ya no es válido y se quitó de tu compra`, 'warning');
    cupon = null;
    localStorage.removeItem(CLAVE_CUPON);
  }
}

async function iniciar() {
  try {
    const [carrito, perfil] = await Promise.all([api.get('/carrito'), api.get('/usuarios/perfil')]);

    items = carrito.items.map((item) => ({ ...item, cantidad: Number(item.cantidad), stock: Number(item.stock) }));

    if (items.length === 0) {
      window.location.href = '/carrito.html';
      return;
    }

    if (items.some((item) => item.cantidad > item.stock)) {
      window.location.href = '/carrito.html';
      return;
    }

    direccionRegistrada = [perfil.direccion, perfil.ciudad].filter(Boolean).join(', ');
    if (direccionRegistrada) {
      textoDireccionRegistrada.textContent = direccionRegistrada;
    } else {
      textoDireccionRegistrada.textContent = 'No tienes una dirección registrada';
      document.getElementById('direccionRegistrada').disabled = true;
      document.getElementById('direccionOtra').checked = true;
      grupoOtraDireccion.classList.remove('d-none');
    }

    if (perfil.nombre) {
      campos.tarjetaTitular.value = `${perfil.nombre} ${perfil.apellido || ''}`.trim();
    }

    cargandoCheckout.classList.add('d-none');
    vistaCheckout.classList.remove('d-none');

    await validarCuponGuardado();
    renderizarResumen();
  } catch (error) {
    cargandoCheckout.classList.add('d-none');
    vistaCheckout.classList.remove('d-none');
    mostrarAlerta(error.message, 'danger');
  }
}

if (usuario && usuario.rol === 'CLIENTE') {
  iniciar();
}