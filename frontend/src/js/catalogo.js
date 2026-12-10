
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

const contenedorProductos = document.getElementById('contenedorProductos');
const buscarProducto = document.getElementById('buscarProducto');
const filtroCategoria = document.getElementById('filtroCategoria');
const btnLimpiar = document.getElementById('btnLimpiar');
const paginacion = document.getElementById('paginacion');
const cantidadResultados = document.getElementById('cantidadResultados');
const mensajeCatalogo = document.getElementById('mensajeCatalogo');


let paginaActual = 1;
const limite = 8;

let busquedaActual = '';
let categoriaActual = '';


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


async function cargarCategorias() {
    try {
        const respuesta = await api.get('/categorias');

        respuesta.categorias
            .filter(categoria => categoria.activa !== false)
            .forEach(categoria => {

                const opcion = document.createElement('option');

                opcion.value = categoria.id_categoria;
                opcion.textContent = categoria.nombre;

                filtroCategoria.appendChild(opcion);
            });

    } catch (error) {
        console.error('Error al cargar categorías:', error);
        mostrarMensaje('No se pudieron cargar las categorías.', 'danger');
    }
}


async function cargarProductos() {

    contenedorProductos.replaceChildren();

    cantidadResultados.textContent = 'Cargando productos...';

    mensajeCatalogo.replaceChildren();

    const parametros = new URLSearchParams({
        q: busquedaActual,
        categoria: categoriaActual,
        page: paginaActual,
        limit: limite
    });

    try {

        const respuesta = await api.get(
            `/productos?${parametros.toString()}`
        );

        mostrarProductos(respuesta.productos);

        mostrarPaginacion(respuesta.paginacion);

        cantidadResultados.textContent =
            `${respuesta.paginacion.totalRegistros} productos encontrados`;

    } catch (error) {

        console.error('Error al cargar productos:', error);

        cantidadResultados.textContent = '';

        mostrarMensaje(
            error.message || 'No se pudieron cargar los productos.',
            'danger'
        );
    }
}



function mostrarProductos(productos) {

    contenedorProductos.replaceChildren();

    if (!productos || productos.length === 0) {

        const mensaje = document.createElement('div');

        mensaje.className = 'col-12 text-center py-5';

        const titulo = document.createElement('h5');
        titulo.textContent = 'No se encontraron productos';

        const descripcion = document.createElement('p');
        descripcion.className = 'text-secondary';
        descripcion.textContent =
            'Prueba con otra búsqueda o selecciona otra categoría.';

        mensaje.append(titulo, descripcion);

        contenedorProductos.appendChild(mensaje);

        return;
    }

    productos.forEach(producto => {

        // Columna
        const columna = document.createElement('div');

        columna.className = 'col-12 col-sm-6 col-lg-3';

        // Tarjeta
        const tarjeta = document.createElement('article');

        tarjeta.className = 'producto-tarjeta';

        // Imagen
        const imagen = document.createElement('img');

        imagen.src = producto.imagen_url ||
            'https://placehold.co/400x400?text=Producto';

        imagen.alt = producto.nombre;

        imagen.onerror = () => {
            imagen.onerror = null;
            imagen.src = 'https://placehold.co/400x400?text=Sin+imagen';
        };

        // Categoría
        const categoria = document.createElement('small');

        categoria.className = 'text-secondary mt-3';

        categoria.textContent = producto.categoria_nombre || 'Sin categoría';

        // Nombre
        const nombre = document.createElement('h6');

        nombre.className = 'producto-nombre';

        nombre.textContent = producto.nombre;

        // Descripción
        const descripcion = document.createElement('p');

        descripcion.className = 'text-secondary small';

        descripcion.textContent = producto.descripcion || 'Sin descripción';

        // Precio
        const precio = document.createElement('p');

        precio.className = 'producto-precio mb-2';

        precio.textContent =
            `$${Number(producto.precio).toFixed(2)}`;

        // Disponibilidad
        const stock = document.createElement('small');

        stock.className = producto.stock > 0
            ? 'text-success mb-3'
            : 'text-danger mb-3';

        stock.textContent = producto.stock > 0
            ? 'Disponible'
            : 'Agotado';

        // Botón
        const boton = document.createElement('a');

        boton.href = `/producto.html?id=${producto.id_producto}`;

        boton.className = 'btn btn-primary mt-auto';

        boton.textContent = 'Ver producto';

        // Construir tarjeta
        tarjeta.append(
            imagen,
            categoria,
            nombre,
            descripcion,
            precio,
            stock,
            boton
        );

        columna.appendChild(tarjeta);

        contenedorProductos.appendChild(columna);
    });
}

function mostrarPaginacion(datos) {

    paginacion.replaceChildren();

    if (!datos || datos.totalPaginas <= 1) {
        return;
    }

    crearBotonPagina(
        'Anterior',
        paginaActual - 1,
        paginaActual === 1
    );

    // Números de página
    for (let i = 1; i <= datos.totalPaginas; i++) {

        const elemento = document.createElement('li');

        elemento.className = 'page-item';

        if (i === paginaActual) {
            elemento.classList.add('active');
        }

        const boton = document.createElement('button');

        boton.className = 'page-link';

        boton.textContent = i;

        boton.addEventListener('click', () => cambiarPagina(i));

        elemento.appendChild(boton);

        paginacion.appendChild(elemento);
    }

    crearBotonPagina(
        'Siguiente',
        paginaActual + 1,
        paginaActual === datos.totalPaginas
    );
}


function crearBotonPagina(texto, numero, deshabilitado) {

    const elemento = document.createElement('li');

    elemento.className = 'page-item';

    if (deshabilitado) {
        elemento.classList.add('disabled');
    }

    const boton = document.createElement('button');

    boton.className = 'page-link';

    boton.textContent = texto;

    boton.disabled = deshabilitado;

    boton.addEventListener('click', () => cambiarPagina(numero));

    elemento.appendChild(boton);

    paginacion.appendChild(elemento);
}


function cambiarPagina(numero) {

    paginaActual = numero;

    cargarProductos();

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

function mostrarMensaje(texto, tipo) {

    const alerta = document.createElement('div');

    alerta.className = `alert alert-${tipo}`;

    alerta.textContent = texto;

    mensajeCatalogo.replaceChildren(alerta);
}

let temporizadorBusqueda;

buscarProducto.addEventListener('input', () => {

    clearTimeout(temporizadorBusqueda);

    temporizadorBusqueda = setTimeout(() => {

        busquedaActual = buscarProducto.value.trim();

        paginaActual = 1;

        cargarProductos();

    }, 400);
});


// Filtrar por categoría
filtroCategoria.addEventListener('change', () => {

    categoriaActual = filtroCategoria.value;

    paginaActual = 1;

    cargarProductos();
});


btnLimpiar.addEventListener('click', () => {

    buscarProducto.value = '';

    filtroCategoria.value = '';

    busquedaActual = '';

    categoriaActual = '';

    paginaActual = 1;

    cargarProductos();
});



async function iniciarCatalogo() {

     actualizarMenuUsuario();

    await cargarCategorias();

    await cargarProductos();

}

iniciarCatalogo();
