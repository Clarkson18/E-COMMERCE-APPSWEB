import { apiFetch, estrellasTexto, formatearFecha, formatearMoneda, sanitizarUrlImagen } from '../api.js';
import { agregarProductoAlCarrito } from '../carrito-storage.js';
import { actualizarContadorCarritoUI, inicializarLayout, limpiarAviso, mostrarAviso } from '../sesion-ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    inicializarLayout();

    const aviso = document.getElementById('aviso-detalle');
    const imgEl = document.getElementById('detalle-img');
    const ratingEl = document.getElementById('detalle-rating');
    const tituloEl = document.getElementById('detalle-titulo');
    const descEl = document.getElementById('detalle-descripcion');
    const precioEl = document.getElementById('detalle-precio');
    const dispEl = document.getElementById('detalle-disponibilidad');
    const stockEl = document.getElementById('detalle-stock');
    const selectCantidad = document.getElementById('cantidad');
    const btnAgregar = document.getElementById('btn-agregar-carrito');
    const btnComprar = document.getElementById('btn-comprar-ahora');
    const linkResenia = document.getElementById('enlace-crear-resenia');
    const listaOpiniones = document.getElementById('lista-opiniones');

    async function resolverProductoId() {
        const params = new URLSearchParams(window.location.search);
        const idParam = params.get('id');
        if (idParam && Number.isInteger(Number(idParam)) && Number(idParam) > 0) {
            return Number(idParam);
        }
        const catalogo = await apiFetch('/api/productos');
        if (Array.isArray(catalogo) && catalogo.length > 0) {
            return catalogo[0].id;
        }
        return null;
    }

    function poblarSelectCantidad(stock) {
        if (!selectCantidad) {
            return;
        }
        selectCantidad.replaceChildren();
        const max = Math.min(Math.max(0, Number(stock || 0)), 10);
        if (max === 0) {
            const opt = document.createElement('option');
            opt.value = '0';
            opt.textContent = '0';
            selectCantidad.appendChild(opt);
            selectCantidad.disabled = true;
            return;
        }
        selectCantidad.disabled = false;
        for (let i = 1; i <= max; i++) {
            const opt = document.createElement('option');
            opt.value = String(i);
            opt.textContent = String(i);
            selectCantidad.appendChild(opt);
        }
    }

    function renderizarResenias(resenias) {
        if (!listaOpiniones) {
            return;
        }
        listaOpiniones.replaceChildren();

        if (!Array.isArray(resenias) || resenias.length === 0) {
            const card = document.createElement('div');
            card.className = 'opinion-card';
            const p = document.createElement('p');
            p.textContent = 'Aún no hay opiniones registradas para este producto.';
            card.appendChild(p);
            listaOpiniones.appendChild(card);
            return;
        }

        for (const r of resenias) {
            const card = document.createElement('div');
            card.className = 'opinion-card';

            const autor = document.createElement('h3');
            autor.textContent = r.autorNombre;

            const meta = document.createElement('p');
            meta.className = 'opinion-meta';
            meta.textContent = `${r.calificacion} estrellas · ${formatearFecha(r.fecha)}`;

            const texto = document.createElement('p');
            texto.className = 'opinion-texto';
            texto.textContent = r.comentario;

            card.append(autor, meta, texto);
            listaOpiniones.appendChild(card);
        }
    }

    try {
        const productoId = await resolverProductoId();
        if (!productoId) {
            if (tituloEl) tituloEl.textContent = 'No hay productos disponibles';
            if (btnAgregar) btnAgregar.disabled = true;
            if (btnComprar) btnComprar.disabled = true;
            mostrarAviso(aviso, 'El catálogo no tiene productos activos en este momento.', 'info');
            return;
        }

        const [producto, resenias] = await Promise.all([
            apiFetch(`/api/productos/${productoId}`),
            apiFetch(`/api/productos/${productoId}/resenias`),
        ]);

        if (imgEl) {
            imgEl.src = sanitizarUrlImagen(producto.imagenUrl);
            imgEl.alt = producto.nombre;
        }
        if (ratingEl) {
            ratingEl.textContent = estrellasTexto(producto.calificacionPromedio, producto.totalResenias);
        }
        if (tituloEl) tituloEl.textContent = producto.nombre;
        if (descEl) descEl.textContent = producto.descripcion || 'Sin descripción disponible.';
        if (precioEl) precioEl.textContent = formatearMoneda(producto.precio);
        if (dispEl) {
            dispEl.textContent = producto.disponible ? 'Disponible' : 'Agotado';
            dispEl.classList.toggle('agotado', !producto.disponible);
        }
        if (stockEl) stockEl.textContent = `Stock: ${producto.stock}`;
        if (linkResenia) linkResenia.href = `/crearResenia?productoId=${encodeURIComponent(producto.id)}`;

        poblarSelectCantidad(producto.stock);

        if (btnAgregar) {
            btnAgregar.disabled = !producto.disponible;
            btnAgregar.addEventListener('click', () => {
                limpiarAviso(aviso);
                const cantidad = Number(selectCantidad?.value || 1);
                const { limitadoPorStock } = agregarProductoAlCarrito(producto.id, cantidad, producto.stock);
                actualizarContadorCarritoUI();
                if (limitadoPorStock) {
                    mostrarAviso(
                        aviso,
                        `Tu carrito alcanzó el máximo disponible (${producto.stock}) para este producto.`,
                        'info');
                } else {
                    mostrarAviso(aviso, `Se agregaron ${cantidad} unidad(es) al carrito.`, 'exito');
                }
            });
        }

        if (btnComprar) {
            btnComprar.disabled = !producto.disponible;
            btnComprar.addEventListener('click', () => {
                const cantidad = Number(selectCantidad?.value || 1);
                agregarProductoAlCarrito(producto.id, cantidad, producto.stock);
                actualizarContadorCarritoUI();
                window.location.href = '/procesoPago';
            });
        }

        renderizarResenias(resenias);
    } catch (error) {
        if (btnAgregar) btnAgregar.disabled = true;
        if (btnComprar) btnComprar.disabled = true;
        mostrarAviso(aviso, error.mensaje, 'error');
    }
});
