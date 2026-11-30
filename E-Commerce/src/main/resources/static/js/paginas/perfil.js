import { actualizarUsuarioLocal, apiFetch } from '../api.js';
import { inicializarLayout, limpiarAviso, mostrarAviso, renderizarEstadoHeader } from '../sesion-ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    if (!inicializarLayout({ requiereAuth: true })) {
        return;
    }

    const titulo = document.getElementById('titulo-bienvenida');
    const aviso = document.getElementById('aviso-form');
    const form = document.getElementById('form-perfil');
    const btnSubmit = document.getElementById('btn-submit-perfil');

    const inputNombre = document.getElementById('txt_nombre');
    const inputTelefono = document.getElementById('txt_numero');
    const inputEmail = document.getElementById('txt_email');
    const inputDireccion = document.getElementById('txt_direccion');

    async function cargarPerfil() {
        try {
            const perfil = await apiFetch('/api/perfil');
            if (titulo) {
                titulo.textContent = `Bienvenido ${perfil.nombre}`;
            }
            if (inputNombre) inputNombre.value = perfil.nombre || '';
            if (inputTelefono) inputTelefono.value = perfil.telefono || '';
            if (inputEmail) inputEmail.value = perfil.email || '';
            if (inputDireccion) inputDireccion.value = perfil.direccion || '';
            actualizarUsuarioLocal(perfil);
            renderizarEstadoHeader();
        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/login?redirect=/perfilUsuario');
                return;
            }
            mostrarAviso(aviso, error.mensaje, 'error');
        }
    }

    await cargarPerfil();

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();
        limpiarAviso(aviso);

        const payload = {
            nombre: inputNombre?.value.trim() || '',
            telefono: inputTelefono?.value.trim() || '',
            email: inputEmail?.value.trim() || '',
            direccion: inputDireccion?.value.trim() || '',
        };

        btnSubmit.disabled = true;
        try {
            const actualizado = await apiFetch('/api/perfil', {
                method: 'PUT',
                body: payload,
            });
            actualizarUsuarioLocal(actualizado);
            renderizarEstadoHeader();
            if (titulo) {
                titulo.textContent = `Bienvenido ${actualizado.nombre}`;
            }
            const mensajeExito = actualizado.tokenRenovado
                ? 'Perfil y correo electrónico actualizados correctamente (sesión renovada).'
                : 'Perfil actualizado correctamente.';
            mostrarAviso(aviso, mensajeExito, 'exito');
        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/login?redirect=/perfilUsuario');
                return;
            }
            mostrarAviso(aviso, error.mensaje, 'error', error.erroresValidacion);
        } finally {
            btnSubmit.disabled = false;
        }
    });
});
