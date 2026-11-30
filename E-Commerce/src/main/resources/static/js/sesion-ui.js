import { cerrarSesionLocal, estaAutenticado, obtenerUsuarioLocal } from './api.js';
import { contarUnidadesCarrito } from './carrito-storage.js';

export function inicializarLayout({ requiereAuth = false } = {}) {
    if (requiereAuth && !estaAutenticado()) {
        const destino = `${window.location.pathname}${window.location.search}`;
        window.location.replace(`/login?redirect=${encodeURIComponent(destino)}`);
        return false;
    }

    renderizarEstadoHeader();
    actualizarContadorCarritoUI();
    actualizarEnlaceSesionAside();
    return true;
}

export function renderizarEstadoHeader() {
    const contenedorUsuario = document.querySelector('header .usuario');
    if (!contenedorUsuario) {
        return;
    }

    contenedorUsuario.replaceChildren();
    const autenticado = estaAutenticado();
    const usuario = obtenerUsuarioLocal();

    if (autenticado) {
        const linkPerfil = document.createElement('a');
        linkPerfil.href = '/perfilUsuario';
        linkPerfil.className = 'perfil-header-link';

        const img = document.createElement('img');
        img.src = '/imgs/user.png';
        img.alt = 'Mi perfil';
        linkPerfil.appendChild(img);

        if (usuario?.nombre) {
            const nombreSpan = document.createElement('span');
            nombreSpan.className = 'nombre-usuario-header';
            nombreSpan.textContent = usuario.nombre;
            linkPerfil.appendChild(nombreSpan);
        }

        const btnLogout = document.createElement('button');
        btnLogout.type = 'button';
        btnLogout.className = 'btn-cerrar-sesion';
        btnLogout.textContent = 'Cerrar sesión';
        btnLogout.addEventListener('click', () => {
            cerrarSesionLocal();
            window.location.href = '/login?logout=1';
        });

        contenedorUsuario.append(linkPerfil, btnLogout);
    } else {
        const linkLogin = document.createElement('a');
        linkLogin.href = '/login';
        linkLogin.className = 'enlace-sesion-header';

        const img = document.createElement('img');
        img.src = '/imgs/user.png';
        img.alt = 'Iniciar sesión';
        linkLogin.appendChild(img);

        const textoSpan = document.createElement('span');
        textoSpan.textContent = 'Iniciar sesión';
        linkLogin.appendChild(textoSpan);

        contenedorUsuario.appendChild(linkLogin);
    }
}

export function actualizarContadorCarritoUI() {
    const enlaceCarrito = document.querySelector('aside a[href="/carrito"], aside a[href="./carrito.html"]');
    if (!enlaceCarrito) {
        return;
    }
    const unidades = contarUnidadesCarrito();
    enlaceCarrito.textContent = unidades > 0 ? `Carrito (${unidades})` : 'Carrito';
}

function actualizarEnlaceSesionAside() {
    const enlaceLogin = document.querySelector('aside a[href="/login"], aside a[href="./login.html"]');
    if (!enlaceLogin) {
        return;
    }
    if (estaAutenticado()) {
        enlaceLogin.href = '/perfilUsuario';
        enlaceLogin.textContent = 'Mi Perfil';
    } else {
        enlaceLogin.href = '/login';
        enlaceLogin.textContent = 'Iniciar Sesión';
    }
}

export function mostrarAviso(contenedor, mensaje, tipo = 'error', erroresValidacion = null) {
    if (!contenedor) {
        return;
    }
    contenedor.replaceChildren();

    const caja = document.createElement('div');
    caja.className = `alerta-ui alerta-${tipo}`;
    caja.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
    caja.setAttribute('aria-live', 'polite');

    const parrafo = document.createElement('p');
    parrafo.textContent = mensaje;
    caja.appendChild(parrafo);

    if (erroresValidacion && typeof erroresValidacion === 'object') {
        const entradas = Object.entries(erroresValidacion);
        if (entradas.length > 0) {
            const lista = document.createElement('ul');
            lista.className = 'alerta-lista';
            for (const [, detalle] of entradas) {
                const li = document.createElement('li');
                li.textContent = detalle;
                lista.appendChild(li);
            }
            caja.appendChild(lista);
        }
    }

    contenedor.appendChild(caja);
}

export function limpiarAviso(contenedor) {
    if (contenedor) {
        contenedor.replaceChildren();
    }
}
