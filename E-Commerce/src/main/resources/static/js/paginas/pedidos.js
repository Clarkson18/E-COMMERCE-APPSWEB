import { apiFetch, formatearFecha, formatearMoneda } from '../api.js';
import { inicializarLayout, mostrarAviso } from '../sesion-ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    if (!inicializarLayout({ requiereAuth: true })) {
        return;
    }

    const aviso = document.getElementById('aviso-pedidos');
    const tbody = document.getElementById('tabla-pedidos-body');

    function renderizarPedidos(pedidos) {
        if (!tbody) {
            return;
        }
        tbody.replaceChildren();

        if (!Array.isArray(pedidos) || pedidos.length === 0) {
            const fila = document.createElement('tr');
            const celda = document.createElement('td');
            celda.colSpan = 4;
            celda.textContent = 'Todavía no tienes pedidos registrados.';
            fila.appendChild(celda);
            tbody.appendChild(fila);
            return;
        }

        for (const pedido of pedidos) {
            const fila = document.createElement('tr');

            const celdaId = document.createElement('td');
            const enlace = document.createElement('a');
            enlace.href = `/pagoConfirmado?pedidoId=${encodeURIComponent(pedido.id)}`;
            enlace.textContent = `#${pedido.id}`;
            celdaId.appendChild(enlace);

            const celdaFecha = document.createElement('td');
            celdaFecha.textContent = formatearFecha(pedido.fecha);

            const celdaTotal = document.createElement('td');
            celdaTotal.textContent = formatearMoneda(pedido.total);

            const celdaEstado = document.createElement('td');
            celdaEstado.textContent = pedido.estado;

            fila.append(celdaId, celdaFecha, celdaTotal, celdaEstado);
            tbody.appendChild(fila);
        }
    }

    try {
        const pedidos = await apiFetch('/api/pedidos');
        renderizarPedidos(pedidos);
    } catch (error) {
        if (error.status === 401) {
            window.location.replace('/login?redirect=/pedidos');
            return;
        }
        mostrarAviso(aviso, error.mensaje, 'error');
    }
});
