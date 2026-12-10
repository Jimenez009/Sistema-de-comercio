
import {
    api,
    obtenerUsuario,
    obtenerToken,
    cerrarSesion
} from '../api/apiClient.js';

function escaparTexto(texto) {
    const elemento = document.createElement('div');
    elemento.textContent = texto;
    return elemento.innerHTML;
}

// Elementos HTML
const imagenProducto = document.getElementById('imagenProducto');
const categoriaProducto = document.getElementById('categoriaProducto');
const nombreProducto = document.getElementById('nombreProducto');
const skuProducto = document.getElementById('skuProducto');
const precioProducto = document.getElementById('precioProducto');
const descripcionProducto = document.getElementById('descripcionProducto');
const estadoStock = document.getElementById('estadoStock');
const cantidadProducto = document.getElementById('cantidadProducto');
const limiteStock = document.getElementById('limiteStock');
const btnAgregarCarrito = document.getElementById('btnAgregarCarrito');
const mensajeProducto = document.getElementById('mensajeProducto');

const parametros = new URLSearchParams(window.location.search);
const idProducto = parametros.get('id');

let productoActual = null;


function actualizarMenuUsuario() {
    const menu = document.getElementById('menuUsuario');
    if (!menu) return;

    const usuario = obtenerUsuario();
    const token = obtenerToken();

    if (usuario && token) {
        if (usuario.rol === 'CLIENTE') {
            menu.innerHTML = `
                <button
                    class="btn btn-light border dropdown-toggle"
                    type="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
            >
                    <i class="bi bi-person-circle"></i>
                    <span>${escaparTexto(usuario.nombre || 'Mi cuenta')}</span>
                </button>

                <ul class="dropdown-menu dropdown-menu-end">
                    <li>
                        <a class="dropdown-item" href="/perfil.html">
                            <i class="bi bi-person"></i> Mi Perfil
                        </a>
                    </li>
                    <li>
                        <a class="dropdown-item" href="/pedidos.html">
                            <i class="bi bi-box-seam"></i> Mis Pedidos
                        </a>
                    </li>
                    <li><hr class="dropdown-divider"></li>
                    <li>
                        <button class="dropdown-item text-danger"
                            id="btnCerrarSesion">
                            <i class="bi bi-box-arrow-right"></i>
                            Cerrar Sesión
                        </button>
                    </li>
                </ul>
            `;
        } else {
            menu.innerHTML = `
                <a href="/admin.html" class="nav-link">
                    <i class="bi bi-speedometer2"></i>
                    Panel de administración
                </a>

                <button id="btnCerrarSesion"
                    class="btn btn-outline-danger btn-sm">
                    <i class="bi bi-box-arrow-right"></i>
                    Cerrar sesión
                </button>
            `;
        }

        const btnCerrarSesion =
            document.getElementById('btnCerrarSesion');

        btnCerrarSesion.addEventListener('click', () => {
            cerrarSesion();
            localStorage.removeItem('cuponCarrito');
            window.location.href = '/login.html';
        });

    } else {
        menu.innerHTML = `
            <a href="/login.html" class="nav-link">
                <i class="bi bi-person"></i>
                Iniciar sesión
            </a>
            <a href="/registro.html" class="nav-link">
                Registrarse
            </a>
        `;
    }
}


function mostrarMensaje(texto, tipo) {
    const alerta = document.createElement('div');
    alerta.className = `alert alert-${tipo}`;
    alerta.textContent = texto;

    mensajeProducto.replaceChildren(alerta);
}

function mostrarProducto(producto) {
    productoActual = producto;

    imagenProducto.src = producto.imagen_url ||
        'https://placehold.co/600x600?text=Producto';

    imagenProducto.alt = producto.nombre;

    imagenProducto.onerror = () => {
        imagenProducto.onerror = null;
        imagenProducto.src =
            'https://placehold.co/600x600?text=Sin+imagen';
    };

    categoriaProducto.textContent =
        producto.categoria_nombre || 'Sin categoría';

    nombreProducto.textContent = producto.nombre;
    skuProducto.textContent = producto.sku || 'No disponible';

    precioProducto.textContent =
        `$${Number(producto.precio).toFixed(2)}`;

    descripcionProducto.textContent =
        producto.descripcion || 'Este producto no tiene descripción.';

    const stock = Number(producto.stock);

    if (stock > 0) {
        estadoStock.textContent = 'Disponible';
        estadoStock.className = 'text-success fw-semibold ms-1';

        cantidadProducto.min = 1;
        cantidadProducto.max = stock;
        cantidadProducto.value = 1;

        limiteStock.textContent = `${stock} unidades disponibles`;

        btnAgregarCarrito.disabled = false;
    } else {
        estadoStock.textContent = 'Agotado';
        estadoStock.className = 'text-danger fw-semibold ms-1';

        cantidadProducto.value = 0;
        cantidadProducto.disabled = true;

        limiteStock.textContent = 'No hay unidades disponibles.';

        btnAgregarCarrito.disabled = true;
    }
}

async function cargarProducto() {
    if (!idProducto || !Number.isInteger(Number(idProducto)) ||
        Number(idProducto) <= 0) {

        mostrarMensaje(
            'El identificador del producto no es válido.',
            'danger'
        );

        btnAgregarCarrito.disabled = true;
        return;
    }

    try {
        const producto = await api.get(`/productos/${idProducto}`);

        mostrarProducto(producto);

    } catch (error) {
        console.error('Error al consultar el producto:', error);

        mostrarMensaje(
            error.message || 'No se pudo cargar la información del producto.',
            'danger'
        );

        btnAgregarCarrito.disabled = true;
    }
}

async function agregarAlCarrito() {
    if (!productoActual) return;

    const usuario = obtenerUsuario();
    const token = obtenerToken();

    if (!usuario || !token) {
        mostrarMensaje(
            'Debes iniciar sesión para agregar productos al carrito.',
            'warning'
        );

        return;
    }

    if (usuario.rol !== 'CLIENTE') {
        mostrarMensaje(
            'Esta opción está disponible únicamente para cuentas de cliente.',
            'warning'
        );

        return;
    }

    const cantidad = Number(cantidadProducto.value);
    const stock = Number(productoActual.stock);

    if (!Number.isInteger(cantidad) || cantidad < 1) {
        mostrarMensaje(
            'Ingresa una cantidad válida, mayor que cero.',
            'warning'
        );

        return;
    }

    if (cantidad > stock) {
        mostrarMensaje(
            `Solo hay ${stock} unidades disponibles.`,
            'warning'
        );

        return;
    }

    try {
        btnAgregarCarrito.disabled = true;
        btnAgregarCarrito.textContent = 'Agregando...';

        await api.post('/carrito', {
            id_producto: Number(idProducto),
            cantidad: cantidad
        });

        mostrarMensaje(
            '¡Producto agregado correctamente al carrito!',
            'success'
        );

    } catch (error) {
        console.error('Error al agregar al carrito:', error);

        mostrarMensaje(
            error.message || 'No se pudo agregar el producto al carrito.',
            'danger'
        );

    } finally {
        btnAgregarCarrito.disabled = Number(productoActual.stock) <= 0;

        btnAgregarCarrito.innerHTML = `
            <i class="bi bi-cart-plus"></i>
            Agregar al carrito
        `;
    }
}

btnAgregarCarrito.addEventListener('click', agregarAlCarrito);

actualizarMenuUsuario();
cargarProducto();
