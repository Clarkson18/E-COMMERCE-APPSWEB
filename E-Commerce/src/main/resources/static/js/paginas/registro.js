import { apiFetch } from '../api.js';
import { inicializarLayout, limpiarAviso, mostrarAviso } from '../sesion-ui.js';

document.addEventListener('DOMContentLoaded', () => {
    inicializarLayout();

    const form = document.getElementById('form-registro');
    const aviso = document.getElementById('aviso-form');
    const btnSubmit = document.getElementById('btn-submit-registro');

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();
        limpiarAviso(aviso);

        const payload = {
            nombre: document.getElementById('txt_nombre')?.value.trim() || '',
            telefono: document.getElementById('txt_numero')?.value.trim() || '',
            email: document.getElementById('txt_email')?.value.trim() || '',
            direccion: document.getElementById('txt_direccion')?.value.trim() || '',
            contrasenia: document.getElementById('password')?.value || '',
            confirmacionContrasenia: document.getElementById('password_confirm')?.value || '',
        };

        if (payload.contrasenia !== payload.confirmacionContrasenia) {
            mostrarAviso(aviso, 'La contraseña y su confirmación no coinciden.', 'error');
            return;
        }

        btnSubmit.disabled = true;
        try {
            await apiFetch('/api/usuarios', {
                method: 'POST',
                body: payload,
            });
            window.location.href = '/login?registrado=1';
        } catch (error) {
            mostrarAviso(aviso, error.mensaje, 'error', error.erroresValidacion);
            btnSubmit.disabled = false;
        }
    });
});
