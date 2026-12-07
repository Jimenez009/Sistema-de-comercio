import Chart from 'chart.js/auto';
import { api, descargarArchivo } from '../api/apiClient.js';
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
  return Number(cantidad || 0).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD'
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
    dibujarGraficos(respuesta.graficos || {});

    estado.textContent = 'Información actualizada correctamente.';
  } catch (error) {
    estado.textContent = 'No se pudo cargar la información.';
    mostrarAlerta(
      error.message || 'Ocurrió un error al consultar el dashboard.'
    );
  }
}

// ===== Gráficos del dashboard (Chart.js) =====

const COLORES = ['#2563eb', '#38bdf8', '#ef4444', '#f59e0b', '#22c55e', '#f97316', '#8b5cf6'];
const NOMBRES_MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const graficos = {};

Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.color = '#6b7280';

// Convertir '2026-12' en 'dic 2026'
function nombreMes(texto) {
  const [anio, mes] = String(texto).split('-');
  return `${NOMBRES_MES[Number(mes) - 1] || mes} ${anio}`;
}

// Crear o reemplazar un gráfico en su canvas
function crearGrafico(id, configuracion) {
  if (graficos[id]) {
    graficos[id].destroy();
  }
  graficos[id] = new Chart(document.getElementById(id), configuracion);
}

// Mostrar un mensaje cuando todavía no hay datos
function mostrarSinDatos(id) {
  const contenedor = document.getElementById(id).parentElement;
  contenedor.innerHTML = `
    <div class="h-100 d-flex flex-column align-items-center justify-content-center text-secondary small">
      <i class="bi bi-bar-chart fs-2 mb-2"></i>
      Aún no hay ventas para mostrar.
    </div>
  `;
}

// Gráfico 1: ventas mensuales (área)
function graficoVentasMensuales(datos) {
  if (!datos.length) return mostrarSinDatos('graficoVentasMensuales');

  const lienzo = document.getElementById('graficoVentasMensuales');
  const degradado = lienzo.getContext('2d').createLinearGradient(0, 0, 0, 280);
  degradado.addColorStop(0, 'rgba(139, 92, 246, 0.35)');
  degradado.addColorStop(1, 'rgba(37, 99, 235, 0.02)');

  crearGrafico('graficoVentasMensuales', {
    type: 'line',
    data: {
      labels: datos.map((fila) => nombreMes(fila.mes)),
      datasets: [{
        label: 'Ventas',
        data: datos.map((fila) => Number(fila.total_ventas)),
        borderColor: '#7c3aed',
        backgroundColor: degradado,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#7c3aed',
        pointRadius: 4,
      }],
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (contexto) => ` ${formatoMoneda(contexto.parsed.y)}` } },
      },
      scales: {
        y: { beginAtZero: true, ticks: { callback: (valor) => formatoMoneda(valor) } },
        x: { grid: { display: false } },
      },
    },
  });
}

// Gráfico 2: productos más vendidos (barras horizontales)
function graficoTopProductos(datos) {
  if (!datos.length) return mostrarSinDatos('graficoTopProductos');

  crearGrafico('graficoTopProductos', {
    type: 'bar',
    data: {
      labels: datos.map((fila) => fila.nombre),
      datasets: [{
        label: 'Unidades vendidas',
        data: datos.map((fila) => Number(fila.unidades_vendidas)),
        backgroundColor: COLORES,
        borderRadius: 6,
      }],
    },
    options: {
      indexAxis: 'y',
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { beginAtZero: true, ticks: { precision: 0 } },
        y: { grid: { display: false } },
      },
    },
  });
}

// Gráfico 3: ingresos por categoría (dona)
function graficoCategorias(datos) {
  if (!datos.length) return mostrarSinDatos('graficoCategorias');

  crearGrafico('graficoCategorias', {
    type: 'doughnut',
    data: {
      labels: datos.map((fila) => fila.categoria),
      datasets: [{
        data: datos.map((fila) => Number(fila.ingresos)),
        backgroundColor: COLORES,
        borderWidth: 2,
        borderColor: '#ffffff',
      }],
    },
    options: {
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } },
        tooltip: { callbacks: { label: (contexto) => ` ${contexto.label}: ${formatoMoneda(contexto.parsed)}` } },
      },
    },
  });
}

function dibujarGraficos(datos) {
  graficoVentasMensuales(datos.ventasMensuales || []);
  graficoTopProductos(datos.topProductos || []);
  graficoCategorias(datos.ingresosPorCategoria || []);
}

// ===== Reportes PDF y Excel (solo ADMIN) =====

const seccionReportes = document.getElementById('seccionReportes');
const btnReportePdf = document.getElementById('btnReportePdf');
const btnReporteExcel = document.getElementById('btnReporteExcel');
const estadoReporte = document.getElementById('estadoReporte');

async function descargarReporte(boton, ruta, nombreArchivo) {
  const textoOriginal = boton.innerHTML;
  boton.disabled = true;
  boton.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Generando...';
  estadoReporte.className = 'text-secondary small mt-3 mb-0';
  estadoReporte.textContent = '';

  try {
    await descargarArchivo(ruta, nombreArchivo);
    estadoReporte.textContent = `Se descargó ${nombreArchivo}`;
  } catch (error) {
    estadoReporte.className = 'text-danger small mt-3 mb-0';
    estadoReporte.textContent = error.message || 'No se pudo generar el reporte.';
  } finally {
    boton.disabled = false;
    boton.innerHTML = textoOriginal;
  }
}

if (usuario && usuario.rol !== 'ADMIN') {
  seccionReportes.classList.add('d-none');
}

btnReportePdf.addEventListener('click', () => {
  descargarReporte(btnReportePdf, '/reportes/ventas/pdf', 'reporte_ventas.pdf');
});

btnReporteExcel.addEventListener('click', () => {
  descargarReporte(btnReporteExcel, '/reportes/ventas/excel', 'reporte_ventas.xlsx');
});

// Ejecutar solamente si el usuario tiene acceso
if (usuario) {
  cargarDashboard();
}