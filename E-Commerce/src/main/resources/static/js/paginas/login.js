import { apiFetch, guardarSesion } from '../api.js';
import { inicializarLayout, limpiarAviso, mostrarAviso } from '../sesion-ui.js';

document.addEventListener('DOMContentLoaded', () => {
    inicializarLayout();

    const params = new URLSearchParams(window.location.search);
    const aviso = document.getElementById('aviso-form');
    const form = document.getElementById('form-login');
    const btnSubmit = document.getElementById('btn-submit-login');

    if (params.get('registrado') === '1') {
        mostrarAviso(aviso, 'Cuenta creada correctamente. Ya puedes iniciar sesión.', 'exito');
    } else if (params.get('logout') === '1') {
        mostrarAviso(aviso, 'Sesión cerrada correctamente.', 'info');
    }

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();
        limpiarAviso(aviso);

        const email = document.getElementById('txt_email')?.value.trim() || '';
        const contrasenia = document.getElementById('password')?.value || '';

        btnSubmit.disabled = true;
        try {
            const respuesta = await apiFetch('/api/sesiones', {
                method: 'POST',
                body: { email, contrasenia },
            });
            guardarSesion(respuesta.token, respuesta.usuario);

            const redirect = params.get('redirect') || '';
            const destinoSeguro = redirect.startsWith('/') && !redirect.startsWith('//')
                ? redirect
                : '/catalogo';
            window.location.href = destinoSeguro;
        } catch (error) {
            mostrarAviso(aviso, error.mensaje, 'error', error.erroresValidacion);
            btnSubmit.disabled = false;
        }
    });
});
