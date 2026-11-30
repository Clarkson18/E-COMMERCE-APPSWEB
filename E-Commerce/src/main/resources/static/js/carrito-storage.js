const CART_KEY = 'ecommerce_carrito';

export function obtenerCarrito() {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) {
        return [];
    }
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            return [];
        }
        return parsed
            .filter((item) => item && Number.isInteger(Number(item.productoId)) && Number(item.productoId) > 0 && Number.isInteger(Number(item.cantidad)) && Number(item.cantidad) > 0)
            .map((item) => ({
                productoId: Number(item.productoId),
                cantidad: Number(item.cantidad),
            }));
    } catch {
        localStorage.removeItem(CART_KEY);
        return [];
    }
}

export function guardarCarrito(items) {
    const normalizados = Array.isArray(items)
        ? items
            .filter((item) => item && Number(item.productoId) > 0 && Number(item.cantidad) > 0)
            .map((item) => ({
                productoId: Number(item.productoId),
                cantidad: Math.trunc(Number(item.cantidad)),
            }))
        : [];
    localStorage.setItem(CART_KEY, JSON.stringify(normalizados));
    return normalizados;
}

export function agregarProductoAlCarrito(productoId, cantidad = 1, stockMaximo = null) {
    const idNum = Number(productoId);
    const cantNum = Math.max(1, Math.trunc(Number(cantidad) || 1));
    if (!Number.isInteger(idNum) || idNum <= 0) {
        return { carrito: obtenerCarrito(), limitadoPorStock: false };
    }

    const carrito = obtenerCarrito();
    const existente = carrito.find((item) => item.productoId === idNum);
    let nuevaCantidad = (existente ? existente.cantidad : 0) + cantNum;
    let limitadoPorStock = false;

    if (stockMaximo !== null && stockMaximo !== undefined) {
        const tope = Math.max(0, Math.trunc(Number(stockMaximo)));
        if (tope === 0) {
            return { carrito, limitadoPorStock: true };
        }
        if (nuevaCantidad > tope) {
            nuevaCantidad = tope;
            limitadoPorStock = true;
        }
    }

    if (existente) {
        existente.cantidad = nuevaCantidad;
    } else {
        carrito.push({ productoId: idNum, cantidad: nuevaCantidad });
    }

    return { carrito: guardarCarrito(carrito), limitadoPorStock };
}

export function cambiarCantidadEnCarrito(productoId, cantidad) {
    const idNum = Number(productoId);
    const cantNum = Math.trunc(Number(cantidad));
    if (!Number.isInteger(cantNum) || cantNum <= 0) {
        return quitarProductoDelCarrito(idNum);
    }
    const carrito = obtenerCarrito().map((item) =>
        item.productoId === idNum ? { ...item, cantidad: cantNum } : item
    );
    return guardarCarrito(carrito);
}

export function quitarProductoDelCarrito(productoId) {
    const idNum = Number(productoId);
    const filtrado = obtenerCarrito().filter((item) => item.productoId !== idNum);
    return guardarCarrito(filtrado);
}

export function limpiarCarrito() {
    localStorage.removeItem(CART_KEY);
}

export function contarUnidadesCarrito() {
    return obtenerCarrito().reduce((acum, item) => acum + item.cantidad, 0);
}
