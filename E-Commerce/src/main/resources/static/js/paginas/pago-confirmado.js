import { apiFetch, formatearFecha, formatearMoneda } from '../api.js';
import { inicializarLayout, mostrarAviso } from '../sesion-ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    if (!inicializarLayout({ requiereAuth: true })) {
        return;
    }

    const aviso = document.getElementById('aviso-confirmacion');
    const numeroEl = document.getElementById('conf-numero');
    const fechaEl = document.getElementById('conf-fecha');
    const direccionEl = document.getElementById('conf-direccion');
    const destinatarioEl = document.getElementById('conf-destinatario');
    const estadoEl = document.getElementById('conf-estado');
    const listaProductosEl = document.getElementById('conf-lista-productos');
    const totalEl = document.getElementById('conf-total');

    async function resolverPedidoId() {
        const params = new URLSearchParams(window.location.search);
        const paramId = params.get('pedidoId') || params.get('id');
        if (paramId && Number.isInteger(Number(paramId)) && Number(paramId) > 0) {
            return Number(paramId);
        }
        const historial = await apiFetch('/api/pedidos');
        if (Array.isArray(historial) && historial.length > 0) {
            return historial[0].id;
        }
        return null;
    }

    try {
        const pedidoId = await resolverPedidoId();
        if (!pedidoId) {
            mostrarAviso(aviso, 'No se encontró ningún pedido para mostrar.', 'info');
            return;
        }

        const pedido = await apiFetch(`/api/pedidos/${pedidoId}`);

        if (numeroEl) numeroEl.textContent = `#${pedido.id}`;
        if (fechaEl) fechaEl.textContent = formatearFecha(pedido.fecha);
        if (direccionEl) direccionEl.textContent = pedido.direccionEnvio;
        if (destinatarioEl) destinatarioEl.textContent = pedido.destinatario;
        if (estadoEl) estadoEl.textContent = pedido.estado;
        if (totalEl) totalEl.textContent = formatearMoneda(pedido.total);

        if (listaProductosEl) {
            listaProductosEl.replaceChildren();
            for (const detalle of pedido.detalles || []) {
                const fila = document.createElement('div');
                fila.className = 'fila-producto';

                const nombre = document.createElement('span');
                nombre.className = 'prod-nombre';
                nombre.textContent = detalle.productoNombre;

                const cantidad = document.createElement('span');
                cantidad.className = 'prod-cantidad';
                cantidad.textContent = `Cantidad: ${detalle.cantidad} (${formatearMoneda(detalle.precioUnitario)} c/u)`;

                const subtotal = document.createElement('span');
                subtotal.className = 'prod-precio';
                subtotal.textContent = formatearMoneda(detalle.subtotal);

                fila.append(nombre, cantidad, subtotal);
                listaProductosEl.appendChild(fila);
            }
        }
    } catch (error) {
        if (error.status === 401) {
            window.location.replace(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
            return;
        }
        mostrarAviso(aviso, error.mensaje, 'error');
    }
});
