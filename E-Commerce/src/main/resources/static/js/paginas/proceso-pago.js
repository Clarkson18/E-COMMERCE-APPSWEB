import { apiFetch, formatearMoneda, sanitizarUrlImagen } from '../api.js';
import {
    cambiarCantidadEnCarrito,
    limpiarCarrito,
    obtenerCarrito,
    quitarProductoDelCarrito,
} from '../carrito-storage.js';
import { actualizarContadorCarritoUI, inicializarLayout, limpiarAviso, mostrarAviso } from '../sesion-ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    if (!inicializarLayout({ requiereAuth: true })) {
        return;
    }

    const carritoLocal = obtenerCarrito();
    if (carritoLocal.length === 0) {
        window.location.replace('/carrito');
        return;
    }

    const aviso = document.getElementById('aviso-pago');
    const destinatarioEl = document.getElementById('pago-destinatario');
    const direccionActualEl = document.getElementById('pago-direccion-actual');
    const btnCambiarDir = document.getElementById('btn-cambiar-direccion');
    const contenedorEditarDir = document.getElementById('contenedor-editar-direccion');
    const inputDireccion = document.getElementById('input-direccion-envio');
    const productosBox = document.getElementById('pago-productos-box');
    const totalEl = document.getElementById('pago-total');
    const btnConfirmar = document.getElementById('btn-confirmar-pago');
    const botonesMetodo = document.querySelectorAll('#metodos-pago-grid .logo-tarjeta[data-metodo]');

    let metodoPagoSeleccionado = 'VISA';
    let itemsActivos = [];

    botonesMetodo.forEach((btn) => {
        btn.addEventListener('click', () => {
            metodoPagoSeleccionado = btn.dataset.metodo || 'VISA';
            botonesMetodo.forEach((otro) => {
                const activo = otro === btn;
                otro.classList.toggle('metodo-activo', activo);
                otro.setAttribute('aria-pressed', activo ? 'true' : 'false');
            });
        });
    });

    btnCambiarDir?.addEventListener('click', (event) => {
        event.preventDefault();
        if (contenedorEditarDir) {
            const estabaOculto = contenedorEditarDir.hidden;
            contenedorEditarDir.hidden = !estabaOculto;
            if (!contenedorEditarDir.hidden) {
                inputDireccion?.focus();
            }
        }
    });

    inputDireccion?.addEventListener('input', () => {
        if (direccionActualEl) {
            const valor = inputDireccion.value.trim();
            direccionActualEl.textContent = valor || 'Sin dirección especificada';
        }
    });

    function recalcularTotal() {
        const total = itemsActivos.reduce(
            (sum, item) => sum + Number(item.producto.precio) * item.cantidad,
            0
        );
        if (totalEl) {
            totalEl.textContent = formatearMoneda(total);
        }
        if (btnConfirmar) {
            btnConfirmar.disabled = itemsActivos.length === 0;
        }
    }

    function renderizarProductosPago() {
        if (!productosBox) {
            return;
        }
        productosBox.replaceChildren();

        if (itemsActivos.length === 0) {
            const avisoVacio = document.createElement('p');
            avisoVacio.textContent = 'No quedan productos disponibles para confirmar la compra.';
            productosBox.appendChild(avisoVacio);
            recalcularTotal();
            return;
        }

        itemsActivos.forEach((entry, index) => {
            const { producto, cantidad } = entry;

            const itemDiv = document.createElement('div');
            itemDiv.className = 'pago-item';

            const img = document.createElement('img');
            img.src = sanitizarUrlImagen(producto.imagenUrl);
            img.alt = producto.nombre;
            img.className = 'pago-img';

            const detalles = document.createElement('div');
            detalles.className = 'pago-detalles';

            const titulo = document.createElement('p');
            titulo.className = 'pago-titulo';
            titulo.textContent = producto.nombre;

            const controles = document.createElement('div');
            controles.className = 'pago-controles';

            const cantDiv = document.createElement('div');
            cantDiv.className = 'item-cantidad';

            const label = document.createElement('label');
            const selectId = `cant-pago-${producto.id}`;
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
            select.addEventListener('change', () => {
                const nuevaCantidad = Number(select.value);
                entry.cantidad = nuevaCantidad;
                cambiarCantidadEnCarrito(producto.id, nuevaCantidad);
                actualizarContadorCarritoUI();
                precioP.textContent = formatearMoneda(Number(producto.precio) * nuevaCantidad);
                recalcularTotal();
            });

            cantDiv.append(label, select);
            controles.appendChild(cantDiv);

            const btnEliminar = document.createElement('button');
            btnEliminar.type = 'button';
            btnEliminar.className = 'btn-eliminar';
            btnEliminar.textContent = 'Eliminar';
            btnEliminar.addEventListener('click', () => {
                quitarProductoDelCarrito(producto.id);
                itemsActivos = itemsActivos.filter((it) => it.producto.id !== producto.id);
                actualizarContadorCarritoUI();
                if (itemsActivos.length === 0) {
                    window.location.href = '/carrito';
                    return;
                }
                renderizarProductosPago();
            });

            detalles.append(titulo, controles, btnEliminar);

            const precioBox = document.createElement('div');
            precioBox.className = 'pago-precio';
            const precioP = document.createElement('p');
            precioP.textContent = formatearMoneda(Number(producto.precio) * cantidad);
            precioBox.appendChild(precioP);

            itemDiv.append(img, detalles, precioBox);
            productosBox.appendChild(itemDiv);

            if (index < itemsActivos.length - 1) {
                const hr = document.createElement('hr');
                hr.className = 'divisor-pago';
                productosBox.appendChild(hr);
            }
        });

        recalcularTotal();
    }

    try {
        const [perfil, ...resultadosProductos] = await Promise.all([
            apiFetch('/api/perfil'),
            ...carritoLocal.map((item) =>
                apiFetch(`/api/productos/${item.productoId}`)
                    .then((producto) => ({ ok: true, producto, item }))
                    .catch((err) => ({ ok: false, err, item }))
            ),
        ]);

        if (destinatarioEl) destinatarioEl.textContent = perfil.nombre || 'Cliente';
        const dirInicial = perfil.direccion || '';
        if (direccionActualEl) direccionActualEl.textContent = dirInicial || 'Ingresa tu dirección de envío';
        if (inputDireccion) inputDireccion.value = dirInicial;
        if (!dirInicial && contenedorEditarDir) {
            contenedorEditarDir.hidden = false;
        }

        const avisos = [];
        itemsActivos = [];

        for (const res of resultadosProductos) {
            if (!res.ok || !res.producto.disponible || res.producto.stock <= 0) {
                quitarProductoDelCarrito(res.item.productoId);
                avisos.push('Se retiró un producto sin disponibilidad de tu pedido.');
                continue;
            }
            let cantidad = res.item.cantidad;
            if (cantidad > res.producto.stock) {
                cantidad = res.producto.stock;
                cambiarCantidadEnCarrito(res.producto.id, cantidad);
                avisos.push(`La cantidad de "${res.producto.nombre}" se ajustó al stock (${cantidad}).`);
            }
            itemsActivos.push({ producto: res.producto, cantidad });
        }

        actualizarContadorCarritoUI();
        renderizarProductosPago();

        if (avisos.length > 0) {
            mostrarAviso(aviso, avisos.join(' '), 'info');
        }
    } catch (error) {
        if (error.status === 401) {
            window.location.replace('/login?redirect=/procesoPago');
            return;
        }
        mostrarAviso(aviso, error.mensaje, 'error');
        if (btnConfirmar) btnConfirmar.disabled = true;
        return;
    }

    btnConfirmar?.addEventListener('click', async () => {
        limpiarAviso(aviso);

        const direccionEnvio = inputDireccion?.value.trim() || '';
        if (!direccionEnvio) {
            if (contenedorEditarDir) contenedorEditarDir.hidden = false;
            inputDireccion?.focus();
            mostrarAviso(aviso, 'Por favor ingresa una dirección de envío válida.', 'error');
            return;
        }

        if (itemsActivos.length === 0) {
            mostrarAviso(aviso, 'No hay productos disponibles para confirmar el pedido.', 'error');
            return;
        }

        const payload = {
            direccionEnvio,
            metodoPago: metodoPagoSeleccionado,
            detalles: itemsActivos.map((entry) => ({
                productoId: entry.producto.id,
                cantidad: entry.cantidad,
            })),
        };

        btnConfirmar.disabled = true;
        try {
            const pedidoCreado = await apiFetch('/api/pedidos', {
                method: 'POST',
                body: payload,
            });
            limpiarCarrito();
            actualizarContadorCarritoUI();
            window.location.href = `/pagoConfirmado?pedidoId=${encodeURIComponent(pedidoCreado.id)}`;
        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/login?redirect=/procesoPago');
                return;
            }
            mostrarAviso(aviso, error.mensaje, 'error', error.erroresValidacion);
            btnConfirmar.disabled = false;
        }
    });
});
