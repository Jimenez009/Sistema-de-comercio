import bootstrap from 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { api } from '../api/apiClient.js';
import { iniciarPanel, escaparHTML } from './panelAdmin.js';

const usuario = iniciarPanel({
  paginaActiva: 'categorias',
  rolesPermitidos: ['ADMIN', 'GESTOR']
});

const tabla = document.getElementById('listaCategorias');
const alerta = document.getElementById('alertaCategorias');
const alertaModal = document.getElementById('alertaModalCategoria');
const buscador = document.getElementById('buscarCategoria');
const totalCategorias = document.getElementById('totalCategorias');
const formulario = document.getElementById('formCategoria');
const tituloModal = document.getElementById('tituloModalCategoria');
const campoNombre = document.getElementById('categoriaNombre');
const campoDescripcion = document.getElementById('categoriaDescripcion');
const botonGuardar = document.getElementById('guardarCategoria');

const modal = new bootstrap.Modal(document.getElementById('modalCategoria'));

let categorias = [];
let idEditando = null;

function mostrarAlerta(mensaje, tipo = 'danger') {
  alerta.className = `alert alert-${tipo}`;
  alerta.textContent = mensaje;
}

function dibujarCategorias(lista) {
  totalCategorias.textContent = `${lista.length} categoría(s)`;

  if (lista.length === 0) {
    tabla.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-secondary py-4">
          No se encontraron categorías.
        </td>
      </tr>
    `;
    return;
  }

  tabla.innerHTML = lista.map(categoria => {
    const totalProductos = Number(categoria.total_productos || 0);

    return `
      <tr>
        <td class="text-secondary">${escaparHTML(categoria.id_categoria)}</td>
        <td class="fw-semibold">${escaparHTML(categoria.nombre)}</td>
        <td class="text-secondary">${escaparHTML(categoria.descripcion || 'Sin descripción')}</td>
        <td>
          <span class="badge ${totalProductos > 0 ? 'text-bg-primary' : 'text-bg-secondary'}">
            ${totalProductos}
          </span>
        </td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-primary" type="button"
            data-accion="editar" data-id="${escaparHTML(categoria.id_categoria)}"
            aria-label="Editar categoría">
            <i class="bi bi-pencil"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" type="button"
            data-accion="eliminar" data-id="${escaparHTML(categoria.id_categoria)}"
            aria-label="Eliminar categoría">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function filtrarCategorias() {
  const texto = buscador.value.trim().toLowerCase();

  const filtradas = categorias.filter(categoria =>
    String(categoria.nombre || '').toLowerCase().includes(texto) ||
    String(categoria.descripcion || '').toLowerCase().includes(texto)
  );

  dibujarCategorias(filtradas);
}

async function cargarCategorias() {
  try {
    const respuesta = await api.get('/categorias');
    categorias = respuesta.categorias || [];
    filtrarCategorias();
  } catch (error) {
    tabla.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-danger py-4">
          No se pudieron cargar las categorías.
        </td>
      </tr>
    `;
    mostrarAlerta(error.message);
  }
}

function abrirModal(categoria = null) {
  alertaModal.classList.add('d-none');
  formulario.reset();

  idEditando = categoria ? categoria.id_categoria : null;
  tituloModal.textContent = categoria ? 'Editar categoría' : 'Nueva categoría';

  if (categoria) {
    campoNombre.value = categoria.nombre;
    campoDescripcion.value = categoria.descripcion || '';
  }

  modal.show();
}

async function guardarCategoria(evento) {
  evento.preventDefault();

  const nombre = campoNombre.value.trim();

  if (nombre.length < 3) {
    alertaModal.textContent = 'El nombre debe tener al menos 3 caracteres.';
    alertaModal.classList.remove('d-none');
    return;
  }

  const datos = {
    nombre,
    descripcion: campoDescripcion.value.trim()
  };

  try {
    botonGuardar.disabled = true;
    botonGuardar.textContent = 'Guardando...';

    if (idEditando) {
      await api.put(`/categorias/${idEditando}`, datos);
      mostrarAlerta('Categoría actualizada correctamente.', 'success');
    } else {
      await api.post('/categorias', datos);
      mostrarAlerta('Categoría creada correctamente.', 'success');
    }

    modal.hide();
    await cargarCategorias();
  } catch (error) {
    alertaModal.textContent = error.message;
    alertaModal.classList.remove('d-none');
  } finally {
    botonGuardar.disabled = false;
    botonGuardar.textContent = 'Guardar';
  }
}

async function eliminarCategoria(categoria) {
  if (!confirm(`¿Eliminar la categoría "${categoria.nombre}"?`)) return;

  try {
    await api.delete(`/categorias/${categoria.id_categoria}`);
    mostrarAlerta('Categoría eliminada correctamente.', 'success');
    await cargarCategorias();
  } catch (error) {
    mostrarAlerta(error.message);
  }
}

tabla.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;

  const categoria = categorias.find(
    item => String(item.id_categoria) === boton.dataset.id
  );
  if (!categoria) return;

  if (boton.dataset.accion === 'editar') abrirModal(categoria);
  if (boton.dataset.accion === 'eliminar') eliminarCategoria(categoria);
});

document.getElementById('nuevaCategoria')
  .addEventListener('click', () => abrirModal());

formulario.addEventListener('submit', guardarCategoria);
buscador.addEventListener('input', filtrarCategorias);

if (usuario) {
  cargarCategorias();
}