
import { api } from '../api/apiClient.js';
import { iniciarPanel } from './panelAdmin.js';

// Activar protección y barra lateral del administrador
const usuario = iniciarPanel({
  paginaActiva: 'inicio',
  rolesPermitidos: ['ADMIN', 'GESTOR']
});

const elementoVentas = document.getElementById('ventas');
const elementoPedidos = document.getElementById('pedidos');
const elementoClientes = document.getElementById('clientes');
const elementoBajoStock = document.getElementById('bajoStock');
const alerta = document.getElementById('alertaDashboard');
const estado = document.getElementById('estadoDashboard');

// Formatear cantidades como moneda hondureña
function formatoMoneda(cantidad) {
  return Number(cantidad || 0).toLocaleString('es-HN', {
    style: 'currency',
    currency: 'HNL'
  });
}

// Mostrar mensajes en el dashboard
function mostrarAlerta(mensaje, tipo = 'danger') {
  alerta.className = `alert alert-${tipo}`;
  alerta.textContent = mensaje;
}

// Consultar información del backend
async function cargarDashboard() {
  try {
    estado.textContent = 'Cargando información...';
    alerta.className = 'alert d-none';

    const respuesta = await api.get('/dashboard/resumen');

    const kpis = respuesta.kpis;

    elementoVentas.textContent = formatoMoneda(kpis.ventasTotales);
    elementoPedidos.textContent = Number(kpis.totalPedidos || 0).toLocaleString('es-HN');
    elementoClientes.textContent = Number(kpis.totalClientes || 0).toLocaleString('es-HN');
    elementoBajoStock.textContent = Number(kpis.productosBajoStock || 0).toLocaleString('es-HN');

    estado.textContent = 'Información actualizada correctamente.';
  } catch (error) {
    estado.textContent = 'No se pudo cargar la información.';
    mostrarAlerta(
      error.message || 'Ocurrió un error al consultar el dashboard.'
    );
  }
}

// Ejecutar solamente si el usuario tiene acceso
if (usuario) {
  cargarDashboard();
}
