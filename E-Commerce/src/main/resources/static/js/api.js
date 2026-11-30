const TOKEN_KEY = 'ecommerce_jwt_token';
const USER_KEY = 'ecommerce_usuario';

export class ErrorApi extends Error {
    constructor(status, mensaje, erroresValidacion = null) {
        super(mensaje || 'Ocurrió un error al comunicarse con el servidor.');
        this.name = 'ErrorApi';
        this.status = status;
        this.mensaje = mensaje || 'Ocurrió un error al comunicarse con el servidor.';
        this.erroresValidacion = erroresValidacion;
    }
}

export function obtenerToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function obtenerUsuarioLocal() {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
        return null;
    }
    try {
        return JSON.parse(raw);
    } catch {
        localStorage.removeItem(USER_KEY);
        return null;
    }
}

export function estaAutenticado() {
    const token = obtenerToken();
    return Boolean(token && token.trim().length > 0);
}

export function guardarSesion(token, usuario) {
    if (token) {
        localStorage.setItem(TOKEN_KEY, token);
    }
    if (usuario) {
        localStorage.setItem(USER_KEY, JSON.stringify(usuario));
    }
}

export function actualizarUsuarioLocal(usuario) {
    if (usuario) {
        const copia = { ...usuario };
        delete copia.tokenRenovado;
        localStorage.setItem(USER_KEY, JSON.stringify(copia));
    }
}

export function cerrarSesionLocal() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

export async function apiFetch(ruta, { method = 'GET', body = undefined, headers = {} } = {}) {
    const token = obtenerToken();
    const requestHeaders = { ...headers };

    if (token) {
        requestHeaders['Authorization'] = `Bearer ${token}`;
    }

    const opciones = {
        method,
        headers: requestHeaders,
    };

    if (body !== undefined) {
        requestHeaders['Content-Type'] = 'application/json';
        opciones.body = typeof body === 'string' ? body : JSON.stringify(body);
    }

    let respuesta;
    try {
        respuesta = await fetch(ruta, opciones);
    } catch {
        throw new ErrorApi(0, 'No fue posible conectar con el servidor. Verifica que la tienda esté en ejecución.');
    }

    const nuevoToken = respuesta.headers.get('X-New-Token');
    if (nuevoToken) {
        localStorage.setItem(TOKEN_KEY, nuevoToken);
    }

    const contentType = respuesta.headers.get('content-type') || '';
    let data = null;
    if (contentType.includes('application/json')) {
        try {
            data = await respuesta.json();
        } catch {
            data = null;
        }
    }

    if (!respuesta.ok) {
        if (respuesta.status === 401 && !ruta.includes('/api/sesiones')) {
            cerrarSesionLocal();
        }
        const mensaje = data?.mensaje || `Error HTTP ${respuesta.status}`;
        const errores = data?.erroresValidacion || null;
        throw new ErrorApi(respuesta.status, mensaje, errores);
    }

    if (data && typeof data === 'object' && data.tokenRenovado) {
        localStorage.setItem(TOKEN_KEY, data.tokenRenovado);
    }

    return data;
}

export function formatearMoneda(monto) {
    const numero = Number(monto ?? 0);
    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN',
        minimumFractionDigits: 2,
    }).format(Number.isFinite(numero) ? numero : 0);
}

export function formatearFecha(iso) {
    if (!iso) {
        return '-';
    }
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) {
        return String(iso);
    }
    return new Intl.DateTimeFormat('es-MX', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(fecha);
}

export function estrellasTexto(promedio, totalResenias = null) {
    const valor = Number(promedio ?? 0);
    if (!Number.isFinite(valor) || valor <= 0) {
        return 'Sin calificaciones aún';
    }
    const llenas = Math.max(1, Math.min(5, Math.round(valor)));
    const estrellas = '★'.repeat(llenas) + '☆'.repeat(5 - llenas);
    if (totalResenias !== null && totalResenias !== undefined) {
        return `${estrellas} ${valor.toFixed(1)} (${totalResenias})`;
    }
    return `${estrellas} ${valor.toFixed(1)}`;
}

export function sanitizarUrlImagen(url) {
    if (typeof url !== 'string') {
        return '/imgs/Catalogo.png';
    }
    const limpia = url.trim();
    if (limpia.startsWith('/') || limpia.startsWith('https://') || limpia.startsWith('http://')) {
        return limpia;
    }
    return '/imgs/Catalogo.png';
}
