import bootstrap from 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { api } from '../api/apiClient.js';
import { iniciarPanel, escaparHTML } from './panelAdmin.js';

const usuario = iniciarPanel({
  paginaActiva: 'productos',
  rolesPermitidos: ['ADMIN', 'GESTOR']
});

const tabla = document.getElementById('listaProductos');
const alerta = document.getElementById('alertaProductos');
const formulario = document.getElementById('formProducto');
const modalElemento = document.getElementById('modalProducto');

const modal = new bootstrap.Modal(modalElemento);

const buscar = document.getElementById('buscarProducto');
const totalProductos = document.getElementById('totalProductos');
const selectorCategoria = document.getElementById('productoCategoria');

let productos = [];
let categorias = [];

function mostrarAlerta(mensaje, tipo = 'danger') {
  alerta.className = `alert alert-${tipo}`;
  alerta.textContent = mensaje;
}

function ocultarAlerta() {
  alerta.className = 'alert d-none';
}

function moneda(valor) {
  return Number(valor || 0).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD'
  });
}

function limpiarFormulario() {
  formulario.reset();
  document.getElementById('productoId').value = '';
  document.getElementById('tituloModalProducto').textContent = 'Nuevo producto';
  document.getElementById('guardarProducto').textContent = 'Guardar producto';
  document.getElementById('productoSku').disabled = false;
}

function dibujarProductos(lista) {
  totalProductos.textContent = `${lista.length} producto(s)`;

  if (lista.length === 0) {
    tabla.innerHTML = `
      <tr>
        <td colspan="6" class="text-center text-secondary py-4">
          No se encontraron productos.
        </td>
      </tr>
    `;
    return;
  }

  tabla.innerHTML = lista.map(producto => `
    <tr>
      <td>${producto.id_producto}</td>
      <td>
        <div class="fw-semibold">${escaparHTML(producto.nombre)}</div>
        <small class="text-secondary">${escaparHTML(producto.sku)}</small>
      </td>
      <td>${escaparHTML(producto.categoria_nombre || 'Sin categoría')}</td>
      <td>${moneda(producto.precio)}</td>
      <td>
        <span class="badge ${
          Number(producto.stock) <= 5
            ? 'text-bg-warning'
            : 'text-bg-success'
        }">
          ${producto.stock}
        </span>
      </td>
      <td>
        <div class="d-flex gap-1">
          <button class="btn btn-sm btn-outline-primary"
            data-editar="${producto.id_producto}"
            title="Editar producto">
            <i class="bi bi-pencil"></i>
          </button>

          ${usuario.rol === 'ADMIN' ? `
            <button class="btn btn-sm btn-outline-danger"
              data-eliminar="${producto.id_producto}"
              title="Eliminar producto">
              <i class="bi bi-trash"></i>
            </button>
          ` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

function filtrarProductos() {
  const texto = buscar.value.trim().toLowerCase();

  const filtrados = productos.filter(producto =>
    String(producto.nombre || '').toLowerCase().includes(texto) ||
    String(producto.sku || '').toLowerCase().includes(texto) ||
    String(producto.categoria_nombre || '').toLowerCase().includes(texto)
  );

  dibujarProductos(filtrados);
}

async function cargarProductos() {
  try {
    tabla.innerHTML = `
      <tr><td colspan="6" class="text-center py-4">
        Cargando productos...
      </td></tr>
    `;

    const respuesta = await api.get('/productos?limit=100');
    productos = respuesta.productos || [];

    filtrarProductos();
  } catch (error) {
    tabla.innerHTML = `
      <tr><td colspan="6" class="text-center text-danger py-4">
        No se pudieron cargar los productos.
      </td></tr>
    `;
    mostrarAlerta(error.message);
  }
}

async function cargarCategorias() {
  try {
    const respuesta = await api.get('/categorias');
    categorias = respuesta.categorias || [];

    selectorCategoria.innerHTML =
      '<option value="">Selecciona una categoría</option>' +
      categorias.map(categoria => `
        <option value="${categoria.id_categoria}">
          ${escaparHTML(categoria.nombre)}
        </option>
      `).join('');
  } catch (error) {
    mostrarAlerta('No se pudieron cargar las categorías: ' + error.message);
  }
}

function abrirNuevoProducto() {
  limpiarFormulario();
  modal.show();
}

function abrirEditarProducto(id) {
  const producto = productos.find(item =>
    Number(item.id_producto) === Number(id)
  );

  if (!producto) return;

  limpiarFormulario();

  document.getElementById('tituloModalProducto').textContent =
    'Editar producto';

  document.getElementById('guardarProducto').textContent =
    'Guardar cambios';

  document.getElementById('productoId').value = producto.id_producto;
  document.getElementById('productoNombre').value = producto.nombre;
  document.getElementById('productoSku').value = producto.sku;
  document.getElementById('productoSku').disabled = true;
  document.getElementById('productoCategoria').value = producto.id_categoria;
  document.getElementById('productoPrecio').value = producto.precio;
  document.getElementById('productoStock').value = producto.stock;
  document.getElementById('productoImagen').value = producto.imagen_url || '';
  document.getElementById('productoDescripcion').value =
    producto.descripcion || '';

  modal.show();
}

async function guardarProducto(evento) {
  evento.preventDefault();
  ocultarAlerta();

  const id = document.getElementById('productoId').value;

  const datos = {
    id_categoria: Number(selectorCategoria.value),
    nombre: document.getElementById('productoNombre').value.trim(),
    sku: document.getElementById('productoSku').value.trim(),
    precio: Number(document.getElementById('productoPrecio').value),
    stock: Number(document.getElementById('productoStock').value),
    imagen_url: document.getElementById('productoImagen').value.trim() || null,
    descripcion: document.getElementById('productoDescripcion').value.trim()
  };

  try {
    const boton = document.getElementById('guardarProducto');
    boton.disabled = true;
    boton.textContent = 'Guardando...';

    if (id) {
      await api.put(`/productos/${id}`, datos);
    } else {
      await api.post('/productos', datos);
    }

    modal.hide();
    limpiarFormulario();

    mostrarAlerta(
      id ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.',
      'success'
    );

    await cargarProductos();
  } catch (error) {
    mostrarAlerta(error.message);
  } finally {
    const boton = document.getElementById('guardarProducto');
    boton.disabled = false;
    boton.textContent = id ? 'Guardar cambios' : 'Guardar producto';
  }
}

async function eliminarProducto(id) {
  const producto = productos.find(item =>
    Number(item.id_producto) === Number(id)
  );

  if (!producto) return;

  const confirmar = confirm(
    `¿Estás seguro de eliminar el producto "${producto.nombre}"?`
  );

  if (!confirmar) return;

  try {
    await api.delete(`/productos/${id}`);
    mostrarAlerta('Producto eliminado correctamente.', 'success');
    await cargarProductos();
  } catch (error) {
    mostrarAlerta(error.message);
  }
}

document.getElementById('nuevoProducto')
  .addEventListener('click', abrirNuevoProducto);

formulario.addEventListener('submit', guardarProducto);

buscar.addEventListener('input', filtrarProductos);

tabla.addEventListener('click', evento => {
  const botonEditar = evento.target.closest('[data-editar]');
  const botonEliminar = evento.target.closest('[data-eliminar]');

  if (botonEditar) {
    abrirEditarProducto(botonEditar.dataset.editar);
  }

  if (botonEliminar) {
    eliminarProducto(botonEliminar.dataset.eliminar);
  }
});

if (usuario) {
  cargarCategorias();
  cargarProductos();
}
