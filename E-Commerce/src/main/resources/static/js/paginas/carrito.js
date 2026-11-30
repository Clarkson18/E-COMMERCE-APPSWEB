import { apiFetch, estaAutenticado, formatearMoneda, sanitizarUrlImagen } from '../api.js';
import {
    cambiarCantidadEnCarrito,
    obtenerCarrito,
    quitarProductoDelCarrito,
} from '../carrito-storage.js';
import { actualizarContadorCarritoUI, inicializarLayout, mostrarAviso } from '../sesion-ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    inicializarLayout();

    const aviso = document.getElementById('aviso-carrito');
    const contenedorItems = document.getElementById('carrito-items');
    const totalEl = document.getElementById('carrito-total');
    const btnProceder = document.getElementById('btn-proceder-pago');

    let itemsCargados = [];

    function recalcularTotal() {
        const total = itemsCargados.reduce(
            (sum, item) => sum + Number(item.producto.precio) * item.cantidad,
            0
        );
        if (totalEl) {
            totalEl.textContent = formatearMoneda(total);
        }
        if (btnProceder) {
            const hayComprables = itemsCargados.some((item) => item.producto.disponible && item.cantidad > 0);
            btnProceder.disabled = !hayComprables;
        }
    }

    function renderizarCarrito() {
        if (!contenedorItems) {
            return;
        }
        contenedorItems.replaceChildren();

        if (itemsCargados.length === 0) {
            const vacio = document.createElement('div');
            vacio.className = 'carrito-vacio';

            const p = document.createElement('p');
            p.textContent = 'Tu carrito de compras está vacío.';

            const enlace = document.createElement('a');
            enlace.href = '/catalogo';
            enlace.className = 'btn-estilo';
            enlace.textContent = 'Explorar catálogo';

            vacio.append(p, enlace);
            contenedorItems.appendChild(vacio);
            recalcularTotal();
            return;
        }

        itemsCargados.forEach((entry, index) => {
            const { producto, cantidad } = entry;

            const itemDiv = document.createElement('div');
            itemDiv.className = 'carrito-item';

            const img = document.createElement('img');
            img.src = sanitizarUrlImagen(producto.imagenUrl);
            img.alt = producto.nombre;
            img.className = 'item-img';

            const detalles = document.createElement('div');
            detalles.className = 'item-detalles';

            const titulo = document.createElement('p');
            titulo.className = 'item-titulo';
            titulo.textContent = producto.nombre;

            const disponible = document.createElement('p');
            disponible.className = producto.disponible ? 'item-disponible' : 'item-disponible agotado';
            disponible.textContent = producto.disponible ? 'Disponible' : 'Agotado';

            const cantidadBox = document.createElement('div');
            cantidadBox.className = 'item-cantidad';

            const label = document.createElement('label');
            const selectId = `cant-carrito-${producto.id}`;
            label.setAttribute('for', selectId);
            label.textContent = 'Cantidad: ';

            const select = document.createElement('select');
            select.id = selectId;
            const maxOpciones = Math.min(Math.max(1, Number(producto.stock || 0)), 20);
            for (let i = 1; i <= maxOpciones; i++) {
                const option = document.createElement('option');
                option.value = String(i);
                option.textContent = String(i);
                if (i === cantidad) {
                    option.selected = true;
                }
                select.appendChild(option);
            }
            select.disabled = !producto.disponible;
            select.addEventListener('change', () => {
                const nuevaCantidad = Number(select.value);
                entry.cantidad = nuevaCantidad;
                cambiarCantidadEnCarrito(producto.id, nuevaCantidad);
                actualizarContadorCarritoUI();
                precioGrande.textContent = formatearMoneda(Number(producto.precio) * nuevaCantidad);
                recalcularTotal();
            });

            cantidadBox.append(label, select);

            const stockP = document.createElement('p');
            stockP.className = 'item-stock';
            stockP.textContent = `Stock: ${producto.stock}`;

            const btnEliminar = document.createElement('button');
            btnEliminar.type = 'button';
            btnEliminar.className = 'btn-eliminar';
            btnEliminar.textContent = 'Eliminar';
            btnEliminar.addEventListener('click', () => {
                quitarProductoDelCarrito(producto.id);
                itemsCargados = itemsCargados.filter((it) => it.producto.id !== producto.id);
                actualizarContadorCarritoUI();
                renderizarCarrito();
            });

            detalles.append(titulo, disponible, cantidadBox, stockP, btnEliminar);

            const precioBox = document.createElement('div');
            precioBox.className = 'item-precio-box';

            const precioGrande = document.createElement('p');
            precioGrande.className = 'precio-grande';
            precioGrande.textContent = formatearMoneda(Number(producto.precio) * cantidad);

            const impuesto = document.createElement('p');
            impuesto.className = 'impuesto-texto';
            impuesto.textContent = `${formatearMoneda(producto.precio)} c/u`;

            precioBox.append(precioGrande, impuesto);
            itemDiv.append(img, detalles, precioBox);
            contenedorItems.appendChild(itemDiv);

            if (index < itemsCargados.length - 1) {
                const hr = document.createElement('hr');
                hr.className = 'divisor-carrito';
                contenedorItems.appendChild(hr);
            }
        });

        recalcularTotal();
    }

    async function cargarProductosDelCarrito() {
        const carritoLocal = obtenerCarrito();
        if (carritoLocal.length === 0) {
            itemsCargados = [];
            renderizarCarrito();
            return;
        }

        const resultados = await Promise.allSettled(
            carritoLocal.map((item) => apiFetch(`/api/productos/${item.productoId}`))
        );

        const avisosAjuste = [];
        itemsCargados = [];

        resultados.forEach((res, idx) => {
            const itemLocal = carritoLocal[idx];
            if (res.status !== 'fulfilled') {
                quitarProductoDelCarrito(itemLocal.productoId);
                avisosAjuste.push('Se retiró un producto que ya no se encuentra disponible.');
                return;
            }
            const producto = res.value;
            if (!producto.disponible || producto.stock <= 0) {
                quitarProductoDelCarrito(producto.id);
                avisosAjuste.push(`"${producto.nombre}" se agotó y fue retirado del carrito.`);
                return;
            }
            let cantidadAjustada = itemLocal.cantidad;
            if (cantidadAjustada > producto.stock) {
                cantidadAjustada = producto.stock;
                cambiarCantidadEnCarrito(producto.id, cantidadAjustada);
                avisosAjuste.push(`Se ajustó la cantidad de "${producto.nombre}" a ${cantidadAjustada} por stock disponible.`);
            }
            itemsCargados.push({ producto, cantidad: cantidadAjustada });
        });

        actualizarContadorCarritoUI();
        renderizarCarrito();

        if (avisosAjuste.length > 0) {
            mostrarAviso(aviso, avisosAjuste.join(' '), 'info');
        }
    }

    btnProceder?.addEventListener('click', () => {
        if (!estaAutenticado()) {
            window.location.href = '/login?redirect=/procesoPago';
            return;
        }
        window.location.href = '/procesoPago';
    });

    await cargarProductosDelCarrito();
});
