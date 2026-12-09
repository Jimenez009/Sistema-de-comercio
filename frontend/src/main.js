import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './css/styles.css';

// Cargar funcionalidades según la página
if (document.getElementById('contenedorProductos')) {
    import('./js/catalogo.js');
}

if (document.getElementById('formRegistro')) {
    import('./js/registro.js');
}

if (document.getElementById('formPerfil')) {
    import('./js/perfil.js');
}

if (document.getElementById('detalleProducto')) {
    import('./js/producto.js');
}