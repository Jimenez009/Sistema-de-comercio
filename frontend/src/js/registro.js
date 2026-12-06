
import { api } from '../api/apiClient.js';

const formulario = document.getElementById('formRegistro');
const mensaje = document.getElementById('mensaje');
const botonRegistrar = document.getElementById('btnRegistrar');

const nombre = document.getElementById('nombre');
const apellido = document.getElementById('apellido');
const email = document.getElementById('email');
const telefono = document.getElementById('telefono');
const direccion = document.getElementById('direccion');
const ciudad = document.getElementById('ciudad');
const password = document.getElementById('password');
const confirmarPassword = document.getElementById('confirmarPassword');

function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.className = `alert alert-${tipo}`;
}

function validarPassword() {
    if (password.value !== confirmarPassword.value) {
        confirmarPassword.setCustomValidity('Las contraseñas no coinciden');
    } else {
        confirmarPassword.setCustomValidity('');
    }
}

password.addEventListener('input', validarPassword);
confirmarPassword.addEventListener('input', validarPassword);

formulario.addEventListener('submit', async (e) => {
    e.preventDefault();

    validarPassword();

    if (!formulario.checkValidity()) {
        formulario.classList.add('was-validated');
        return;
    }

    const datosCliente = {
        nombre: nombre.value.trim(),
        apellido: apellido.value.trim(),
        email: email.value.trim(),
        telefono: telefono.value.trim(),
        direccion: direccion.value.trim(),
        ciudad: ciudad.value.trim(),
        password: password.value
    };

    const camposObligatorios = [
        datosCliente.nombre,
        datosCliente.apellido,
        datosCliente.email,
        datosCliente.direccion,
        datosCliente.ciudad,
        datosCliente.password
    ];

    if (camposObligatorios.some(campo => !campo)) {
        mostrarMensaje(
            'Todos los campos obligatorios deben completarse.',
            'danger'
        );
        return;
    }

    try {
        botonRegistrar.disabled = true;
        botonRegistrar.innerHTML =
            '<span class="spinner-border spinner-border-sm me-2"></span>Registrando...';

        const respuesta = await api.post(
            '/auth/registro',
            datosCliente
        );

        mostrarMensaje(
            respuesta.mensaje || 'Cuenta creada exitosamente.',
            'success'
        );

        formulario.reset();
        formulario.classList.remove('was-validated');

        setTimeout(() => {
            window.location.href = '/login.html';
        }, 2000);

    } catch (error) {
        mostrarMensaje(error.message, 'danger');

    } finally {
        botonRegistrar.disabled = false;
        botonRegistrar.innerHTML =
            '<i class="bi bi-person-plus me-2"></i>Crear cuenta';
    }
});
