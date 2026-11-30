import { apiFetch, estrellasTexto, sanitizarUrlImagen } from '../api.js';
import { inicializarLayout, limpiarAviso, mostrarAviso } from '../sesion-ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    if (!inicializarLayout({ requiereAuth: true })) {
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const aviso = document.getElementById('aviso-form');
    const imgEl = document.getElementById('resenia-producto-img');
    const ratingEl = document.getElementById('resenia-producto-rating');
    const nombreEl = document.getElementById('resenia-producto-nombre');
    const form = document.getElementById('form-resenia');
    const selectCalif = document.getElementById('select-calificacion');
    const txtComentario = document.getElementById('txt-comentario');
    const btnCancelar = document.getElementById('btn-cancelar-resenia');
    const btnPublicar = document.getElementById('btn-publicar-resenia');

    async function resolverProductoId() {
        const paramId = params.get('productoId') || params.get('id');
        if (paramId && Number.isInteger(Number(paramId)) && Number(paramId) > 0) {
            return Number(paramId);
        }
        const catalogo = await apiFetch('/api/productos');
        if (Array.isArray(catalogo) && catalogo.length > 0) {
            return catalogo[0].id;
        }
        return null;
    }

    let productoId = null;
    try {
        productoId = await resolverProductoId();
        if (!productoId) {
            if (btnPublicar) btnPublicar.disabled = true;
            mostrarAviso(aviso, 'No hay un producto seleccionado para reseñar.', 'error');
            return;
        }

        const producto = await apiFetch(`/api/productos/${productoId}`);
        if (imgEl) {
            imgEl.src = sanitizarUrlImagen(producto.imagenUrl);
            imgEl.alt = producto.nombre;
        }
        if (ratingEl) {
            ratingEl.textContent = estrellasTexto(producto.calificacionPromedio, producto.totalResenias);
        }
        if (nombreEl) {
            nombreEl.textContent = producto.nombre;
        }
    } catch (error) {
        if (btnPublicar) btnPublicar.disabled = true;
        mostrarAviso(aviso, error.mensaje, 'error');
        return;
    }

    btnCancelar?.addEventListener('click', () => {
        window.location.href = `/detallesProducto?id=${encodeURIComponent(productoId)}`;
    });

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();
        limpiarAviso(aviso);

        const calificacion = Number(selectCalif?.value || 5);
        const comentario = txtComentario?.value.trim() || '';

        btnPublicar.disabled = true;
        try {
            await apiFetch(`/api/productos/${productoId}/resenias`, {
                method: 'POST',
                body: { calificacion, comentario },
            });
            window.location.href = `/detallesProducto?id=${encodeURIComponent(productoId)}`;
        } catch (error) {
            if (error.status === 401) {
                window.location.replace(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
                return;
            }
            mostrarAviso(aviso, error.mensaje, 'error', error.erroresValidacion);
            btnPublicar.disabled = false;
        }
    });
});
