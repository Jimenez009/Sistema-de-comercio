import {
    api,
    obtenerToken,
    obtenerUsuario
} from '../api/apiClient.js';

const formPerfil = document.getElementById('formPerfil');

const inputNombre = document.getElementById('nombre');
const inputApellido = document.getElementById('apellido');
const inputEmail = document.getElementById('email');
const inputTelefono = document.getElementById('telefono');
const inputDireccion = document.getElementById('direccion');
const inputCiudad = document.getElementById('ciudad');

const mensajePerfil = document.getElementById('mensajePerfil');

const btnGuardar = document.getElementById('btnGuardar');
const textoBoton = document.getElementById('textoBoton');
const spinnerBoton = document.getElementById('spinnerBoton');

function mostrarMensaje(texto, tipo) {

    mensajePerfil.replaceChildren();

    const alerta = document.createElement('div');

    alerta.className = `alert alert-${tipo}`;
    alerta.textContent = texto;

    mensajePerfil.appendChild(alerta);
}

function verificarSesion() {

    const token = obtenerToken();
    const usuario = obtenerUsuario();

    if (!token || !usuario) {
        window.location.href = '/login.html';
        return false;
    }

    if (usuario.rol !== 'CLIENTE') {
        window.location.href = '/admin.html';
        return false;
    }

    return true;
}

async function cargarPerfil() {

    try {

        const perfil = await api.get('/usuarios/perfil');

        inputNombre.value = perfil.nombre || '';
        inputApellido.value = perfil.apellido || '';
        inputEmail.value = perfil.email || '';
        inputTelefono.value = perfil.telefono || '';
        inputDireccion.value = perfil.direccion || '';
        inputCiudad.value = perfil.ciudad || '';

    } catch (error) {

        console.error('Error al cargar el perfil:', error);

        mostrarMensaje(
            error.message || 'No se pudo cargar tu información.',
            'danger'
        );

    }
}

function cambiarEstadoBoton(cargando) {

    btnGuardar.disabled = cargando;

    textoBoton.textContent = cargando
        ? 'Guardando...'
        : 'Guardar cambios';

    spinnerBoton.classList.toggle('d-none', !cargando);
}

formPerfil.addEventListener('submit', async (evento) => {

    evento.preventDefault();

    mensajePerfil.replaceChildren();

    const nombre = inputNombre.value.trim();
    const apellido = inputApellido.value.trim();
    const telefono = inputTelefono.value.trim();
    const direccion = inputDireccion.value.trim();
    const ciudad = inputCiudad.value.trim();

    inputNombre.value = nombre;
    inputApellido.value = apellido;
    inputTelefono.value = telefono;
    inputDireccion.value = direccion;
    inputCiudad.value = ciudad;

    if (!formPerfil.checkValidity()) {

        formPerfil.classList.add('was-validated');

        mostrarMensaje(
            'Revisa los campos obligatorios antes de guardar.',
            'danger'
        );

        return;
    }

    const datosPerfil = {
        nombre,
        apellido,
        telefono,
        direccion,
        ciudad
    };

    try {

        cambiarEstadoBoton(true);

        const respuesta = await api.put(
            '/usuarios/perfil',
            datosPerfil
        );

        mostrarMensaje(
            respuesta.mensaje || 'Perfil actualizado correctamente.',
            'success'
        );

        formPerfil.classList.remove('was-validated');

    } catch (error) {

        console.error('Error al actualizar el perfil:', error);

        mostrarMensaje(
            error.message || 'No se pudieron guardar los cambios.',
            'danger'
        );

    } finally {

        cambiarEstadoBoton(false);

    }

});

async function iniciarPerfil() {

    if (!verificarSesion()) {
        return;
    }

    await cargarPerfil();

}

iniciarPerfil();