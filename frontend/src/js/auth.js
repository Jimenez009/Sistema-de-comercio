import { api, guardarSesion, obtenerUsuario, cerrarSesion } from '../api/apiClient.js';

const formLogin = document.getElementById('formLogin');
const inputEmail = document.getElementById('email');
const inputPassword = document.getElementById('password');
const errorEmail = document.getElementById('errorEmail');
const errorPassword = document.getElementById('errorPassword');
const alertaError = document.getElementById('alertaError');
const btnIngresar = document.getElementById('btnIngresar');
const textoBoton = document.getElementById('textoBoton');
const spinnerBoton = document.getElementById('spinnerBoton');
const btnVerPassword = document.getElementById('btnVerPassword');

function redirigirSegunRol(rol) {
  if (rol === 'ADMIN' || rol === 'GESTOR') {
    window.location.href = '/admin.html';
  } else {
    window.location.href = '/index.html';
  }
}

const NOMBRES_ROL = { ADMIN: 'Administrador', GESTOR: 'Gestor', CLIENTE: 'Cliente' };

function mostrarSesionActiva(usuario) {
  const destino = usuario.rol === 'CLIENTE' ? 'a la tienda' : 'al panel';
  document.getElementById('sesionNombre').textContent = usuario.nombre;
  document.getElementById('sesionRol').textContent = NOMBRES_ROL[usuario.rol] || usuario.rol;
  document.getElementById('btnContinuar').textContent = `Continuar ${destino}`;
  document.getElementById('sesionActiva').classList.remove('d-none');
  formLogin.classList.add('d-none');
  document.getElementById('enlaceRegistro').classList.add('d-none');
}

const usuarioActual = obtenerUsuario();
if (usuarioActual) {
  mostrarSesionActiva(usuarioActual);
}

document.getElementById('btnContinuar').addEventListener('click', () => {
  redirigirSegunRol(usuarioActual.rol);
});

document.getElementById('btnCambiarCuenta').addEventListener('click', () => {
  cerrarSesion();
  localStorage.removeItem('cuponCarrito');
  document.getElementById('sesionActiva').classList.add('d-none');
  formLogin.classList.remove('d-none');
  document.getElementById('enlaceRegistro').classList.remove('d-none');
  inputEmail.focus();
});

function mostrarError(mensaje) {
  alertaError.textContent = mensaje;
  alertaError.classList.remove('d-none');
}

function limpiarErrores() {
  alertaError.classList.add('d-none');
  errorEmail.textContent = '';
  errorPassword.textContent = '';
  inputEmail.classList.remove('is-invalid');
  inputPassword.classList.remove('is-invalid');
}

function validarFormulario(email, password) {
  let valido = true;
  const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!email) {
    errorEmail.textContent = 'El correo es obligatorio';
    inputEmail.classList.add('is-invalid');
    valido = false;
  } else if (!formatoCorreo.test(email)) {
    errorEmail.textContent = 'Ingresa un correo válido';
    inputEmail.classList.add('is-invalid');
    valido = false;
  }

  if (!password) {
    errorPassword.textContent = 'La contraseña es obligatoria';
    inputPassword.classList.add('is-invalid');
    valido = false;
  }

  return valido;
}

function cambiarEstadoBoton(cargando) {
  btnIngresar.disabled = cargando;
  textoBoton.textContent = cargando ? 'Ingresando...' : 'Ingresar';
  spinnerBoton.classList.toggle('d-none', !cargando);
}

btnVerPassword.addEventListener('click', () => {
  const oculto = inputPassword.type === 'password';
  inputPassword.type = oculto ? 'text' : 'password';
  btnVerPassword.innerHTML = oculto ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>';
});

formLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limpiarErrores();

  const email = inputEmail.value.trim();
  const password = inputPassword.value;

  if (!validarFormulario(email, password)) return;

  cambiarEstadoBoton(true);

  try {
    const datos = await api.post('/auth/login', { email, password });
    guardarSesion(datos.token, datos.usuario);
    redirigirSegunRol(datos.usuario.rol);
  } catch (error) {
    mostrarError(error.message);
  } finally {
    cambiarEstadoBoton(false);
  }
});