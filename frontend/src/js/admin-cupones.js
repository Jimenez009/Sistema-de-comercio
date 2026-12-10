import bootstrap from 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { api } from '../api/apiClient.js';
import { iniciarPanel, escaparHTML } from './panelAdmin.js';

const usuario = iniciarPanel({
  paginaActiva: 'cupones',
  rolesPermitidos: ['ADMIN', 'GESTOR']
});

const tabla = document.getElementById('listaCupones');
const alerta = document.getElementById('alertaCupones');
const buscador = document.getElementById('buscarCupon');
const totalCupones = document.getElementById('totalCupones');
const formulario = document.getElementById('formCupon');

const modal = new bootstrap.Modal(
  document.getElementById('modalCupon')
);

let cupones = [];

function mostrarAlerta(mensaje, tipo = 'danger') {
  alerta.className = `alert alert-${tipo}`;
  alerta.textContent = mensaje;
}

function formatoFecha(fecha) {
  if (!fecha) return 'Sin vencimiento';

  const fechaValida = new Date(fecha);

  if (Number.isNaN(fechaValida.getTime())) return 'No disponible';

  return fechaValida.toLocaleDateString('es-HN');
}

function estadoCupon(cupon) {
  const vencido = cupon.fecha_expiracion &&
    new Date(cupon.fecha_expiracion + 'T23:59:59') < new Date();

  const agotado = cupon.usos_maximos !== null &&
    cupon.usos_maximos !== undefined &&
    Number(cupon.usos_actuales) >= Number(cupon.usos_maximos);

  if (!cupon.activo || vencido || agotado) {
    return '<span class="badge text-bg-danger">Inactivo</span>';
  }

  return '<span class="badge text-bg-success">Activo</span>';
}

function dibujarCupones(lista) {
  totalCupones.textContent = `${lista.length} cupón(es)`;

  if (lista.length === 0) {
    tabla.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-secondary py-4">
          No se encontraron cupones.
        </td>
      </tr>
    `;
    return;
  }

  tabla.innerHTML = lista.map(cupon => {
    const descuento = cupon.tipo_descuento === 'PORCENTAJE'
      ? `${cupon.valor}%`
      : `$$ ${Number(cupon.valor).toFixed(2)}`;

    const usos = cupon.usos_maximos == null
      ? `${cupon.usos_actuales} / Ilimitados`
      : `${cupon.usos_actuales} / ${cupon.usos_maximos}`;

    return `
      <tr>
        <td class="fw-semibold">${escaparHTML(cupon.codigo)}</td>
        <td>${descuento}</td>
        <td>${formatoFecha(cupon.fecha_expiracion)}</td>
        <td>${usos}</td>
        <td>${estadoCupon(cupon)}</td>
      </tr>
    `;
  }).join('');
}

function filtrarCupones() {
  const texto = buscador.value.trim().toLowerCase();

  const filtrados = cupones.filter(cupon =>
    String(cupon.codigo || '').toLowerCase().includes(texto)
  );

  dibujarCupones(filtrados);
}

async function cargarCupones() {
  try {
    tabla.innerHTML = `
      <tr>
        <td colspan="5" class="text-center py-4">
          Cargando cupones...
        </td>
      </tr>
    `;

    const respuesta = await api.get('/cupones');
    cupones = respuesta.cupones || [];

    filtrarCupones();
  } catch (error) {
    tabla.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-danger py-4">
          No se pudieron cargar los cupones.
        </td>
      </tr>
    `;

    mostrarAlerta(error.message);
  }
}

function abrirModal() {
  document.getElementById('alertaModalCupon').classList.add('d-none');
  formulario.reset();
  modal.show();
}

async function crearCupon(evento) {
  evento.preventDefault();

  const boton = document.getElementById('guardarCupon');

  const datos = {
    codigo: document.getElementById('cuponCodigo').value.trim().toUpperCase(),
    tipo_descuento: document.getElementById('cuponTipo').value,
    valor: Number(document.getElementById('cuponValor').value),
    fecha_expiracion:
      document.getElementById('cuponFecha').value || null,
    usos_maximos:
      document.getElementById('cuponUsos').value
        ? Number(document.getElementById('cuponUsos').value)
        : null
  };

  if (datos.tipo_descuento === 'PORCENTAJE' && datos.valor > 100) {
    mostrarAlerta('El descuento porcentual no puede superar el 100%.', 'warning');
    return;
  }

  try {
    boton.disabled = true;
    boton.textContent = 'Guardando...';

    await api.post('/cupones', datos);

    modal.hide();
    formulario.reset();

    mostrarAlerta('Cupón creado correctamente.', 'success');

    await cargarCupones();
  } catch (error) {
    const alertaModal = document.getElementById('alertaModalCupon');
    alertaModal.textContent = error.message;
    alertaModal.classList.remove('d-none');
  } finally {
    boton.disabled = false;
    boton.textContent = 'Crear cupón';
  }
}

document.getElementById('nuevoCupon')
  .addEventListener('click', abrirModal);

formulario.addEventListener('submit', crearCupon);
buscador.addEventListener('input', filtrarCupones);

if (usuario) {
  cargarCupones();
}
