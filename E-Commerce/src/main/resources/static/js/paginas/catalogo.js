import { apiFetch, formatearMoneda } from '../api.js';
import { agregarProductoAlCarrito } from '../carrito-storage.js';
import { actualizarContadorCarritoUI, inicializarLayout, limpiarAviso, mostrarAviso } from '../sesion-ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    inicializarLayout();

    const formFiltros = document.getElementById('form-filtros');
    const tbody = document.getElementById('tabla-catalogo-body');
    const aviso = document.getElementById('aviso-catalogo');

    function construirQueryFiltros() {
        const params = new URLSearchParams();
        const nombre = document.getElementById('txt_productos')?.value.trim() || '';
        const precioMaximo = document.getElementById('txt_precio')?.value.trim() || '';
        const orden = document.querySelector('input[name="orden"]:checked')?.value || 'Mayor';

        if (nombre) {
            params.set('nombre', nombre);
        }
        if (precioMaximo) {
            params.set('precioMaximo', precioMaximo);
        }
        if (orden) {
            params.set('orden', orden);
        }
        const qs = params.toString();
        return qs ? `/api/productos?${qs}` : '/api/productos';
    }

    function renderizarProductos(productos) {
        if (!tbody) {
            return;
        }
        tbody.replaceChildren();

        if (!Array.isArray(productos) || productos.length === 0) {
            const fila = document.createElement('tr');
            const celda = document.createElement('td');
            celda.colSpan = 3;
            celda.textContent = 'No se encontraron productos disponibles con los filtros aplicados.';
            fila.appendChild(celda);
            tbody.appendChild(fila);
            return;
        }

        for (const producto of productos) {
            const fila = document.createElement('tr');

            const celdaNombre = document.createElement('td');
            const strong = document.createElement('strong');
            strong.textContent = producto.nombre;
            celdaNombre.appendChild(strong);

            if (!producto.disponible) {
                const badge = document.createElement('span');
                badge.className = 'etiqueta-agotado';
                badge.textContent = ' (Agotado)';
                celdaNombre.appendChild(badge);
            }

            const celdaPrecio = document.createElement('td');
            celdaPrecio.textContent = formatearMoneda(producto.precio);

            const celdaAcciones = document.createElement('td');
            celdaAcciones.className = 'celda-acciones';

            const contenedorBotones = document.createElement('div');
            contenedorBotones.className = 'contenedor-botones';

            const linkDetalles = document.createElement('a');
            linkDetalles.href = `/detallesProducto?id=${encodeURIComponent(producto.id)}`;
            linkDetalles.className = 'btn-estilo btn-detalles';
            linkDetalles.textContent = 'Detalles';

            const btnCarrito = document.createElement('button');
            btnCarrito.type = 'button';
            btnCarrito.className = 'btn-estilo btn-carrito';
            btnCarrito.textContent = producto.disponible ? 'Añadir al carrito' : 'Sin stock';
            btnCarrito.disabled = !producto.disponible;
            btnCarrito.addEventListener('click', () => {
                const { limitadoPorStock } = agregarProductoAlCarrito(producto.id, 1, producto.stock);
                actualizarContadorCarritoUI();
                if (limitadoPorStock) {
                    mostrarAviso(
                        aviso,
                        `Se ajustó la cantidad de "${producto.nombre}" al stock disponible (${producto.stock}).`,
                        'info');
                } else {
                    mostrarAviso(aviso, `"${producto.nombre}" agregado al carrito.`, 'exito');
                }
            });

            const linkResenia = document.createElement('a');
            linkResenia.href = `/crearResenia?productoId=${encodeURIComponent(producto.id)}`;
            linkResenia.className = 'btn-estilo btn-resena';
            linkResenia.textContent = 'Reseña';

            contenedorBotones.append(linkDetalles, btnCarrito, linkResenia);
            celdaAcciones.appendChild(contenedorBotones);

            fila.append(celdaNombre, celdaPrecio, celdaAcciones);
            tbody.appendChild(fila);
        }
    }

    async function cargarCatalogo() {
        limpiarAviso(aviso);
        try {
            const lista = await apiFetch(construirQueryFiltros());
            renderizarProductos(lista);
        } catch (error) {
            mostrarAviso(aviso, error.mensaje, 'error', error.erroresValidacion);
        }
    }

    formFiltros?.addEventListener('submit', async (event) => {
        event.preventDefault();
        await cargarCatalogo();
    });

    await cargarCatalogo();
});
