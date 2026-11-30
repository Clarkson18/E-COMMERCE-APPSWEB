package com.example.E_Commerce.service;

import com.example.E_Commerce.dto.CrearPedidoRequest;
import com.example.E_Commerce.dto.ItemPedidoRequest;
import com.example.E_Commerce.dto.PedidoDetalleResponse;
import com.example.E_Commerce.dto.PedidoResumenResponse;
import com.example.E_Commerce.exception.AccesoDenegadoNegocioException;
import com.example.E_Commerce.exception.RecursoNoEncontradoException;
import com.example.E_Commerce.exception.ReglaNegocioException;
import com.example.E_Commerce.model.DetallePedido;
import com.example.E_Commerce.model.EstadoPedido;
import com.example.E_Commerce.model.Pedido;
import com.example.E_Commerce.model.Producto;
import com.example.E_Commerce.model.RolUsuario;
import com.example.E_Commerce.model.Usuario;
import com.example.E_Commerce.repository.PedidoRepository;
import com.example.E_Commerce.repository.ProductoRepository;
import com.example.E_Commerce.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Servicio transaccional para creación de pedidos con control de stock e historial del cliente.
 */
@Service
@Transactional(readOnly = true)
public class PedidoClienteService {

    private final PedidoRepository pedidos;
    private final ProductoRepository productos;
    private final UsuarioRepository usuarios;

    public PedidoClienteService(
            PedidoRepository pedidos,
            ProductoRepository productos,
            UsuarioRepository usuarios) {
        this.pedidos = pedidos;
        this.productos = productos;
        this.usuarios = usuarios;
    }

    @Transactional
    public PedidoDetalleResponse crearPedido(Long usuarioId, CrearPedidoRequest request) {
        Usuario cliente = obtenerClienteActivo(usuarioId);
        Map<Long, Integer> cantidadesPorProducto = consolidarCantidades(request.detalles());
        Map<Long, Producto> productosBloqueados = validarYBloquearProductos(cantidadesPorProducto);

        Pedido pedido = new Pedido();
        pedido.setUsuario(cliente);
        pedido.setFecha(LocalDateTime.now());
        pedido.setEstado(EstadoPedido.PENDIENTE);
        pedido.setDireccionEnvio(request.direccionEnvio().trim());

        for (Map.Entry<Long, Integer> entry : cantidadesPorProducto.entrySet()) {
            Producto producto = productosBloqueados.get(entry.getKey());
            int cantidad = entry.getValue();
            producto.setStock(producto.getStock() - cantidad);
            productos.save(producto);

            DetallePedido detalle = new DetallePedido();
            detalle.setProducto(producto);
            detalle.setCantidad(cantidad);
            detalle.setPrecioUnitario(producto.getPrecio());
            pedido.agregarDetalle(detalle);
        }

        Pedido guardado = pedidos.save(pedido);
        return PedidoDetalleResponse.desdeEntidad(guardado);
    }

    public List<PedidoResumenResponse> listarPedidosDeCliente(Long usuarioId) {
        obtenerClienteActivo(usuarioId);
        return pedidos.findByUsuarioIdOrderByFechaDescIdDesc(usuarioId).stream()
                .map(PedidoResumenResponse::desdeEntidad)
                .toList();
    }

    public PedidoDetalleResponse obtenerDetallePedidoDeCliente(Long pedidoId, Long usuarioId) {
        obtenerClienteActivo(usuarioId);
        Pedido pedido = pedidos.findWithDetallesById(pedidoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Pedido no encontrado."));
        if (!pedido.getUsuario().getId().equals(usuarioId)) {
            throw new AccesoDenegadoNegocioException("No tienes permisos para consultar este pedido.");
        }
        return PedidoDetalleResponse.desdeEntidad(pedido);
    }

    private Usuario obtenerClienteActivo(Long usuarioId) {
        return usuarios.findById(usuarioId)
                .filter(u -> u.isActivo() && u.getRol() == RolUsuario.CLIENTE)
                .orElseThrow(() -> new AccesoDenegadoNegocioException("La cuenta de cliente no se encuentra activa."));
    }

    private Map<Long, Integer> consolidarCantidades(List<ItemPedidoRequest> items) {
        Map<Long, Integer> cantidadesPorProducto = new LinkedHashMap<>();
        for (ItemPedidoRequest item : items) {
            cantidadesPorProducto.merge(item.productoId(), item.cantidad(), (actual, extra) -> {
                try {
                    return Math.addExact(actual, extra);
                } catch (ArithmeticException ex) {
                    throw new ReglaNegocioException("La cantidad solicitada excede el límite permitido.");
                }
            });
        }
        return cantidadesPorProducto;
    }

    private Map<Long, Producto> validarYBloquearProductos(Map<Long, Integer> cantidadesPorProducto) {
        // Bloquear siempre en orden ascendente de ID para evitar interbloqueos entre compras concurrentes.
        List<Long> idsOrdenados = cantidadesPorProducto.keySet().stream().sorted().toList();
        Map<Long, Producto> productosBloqueados = new LinkedHashMap<>();
        for (Long productoId : idsOrdenados) {
            Producto producto = productos.obtenerPorIdParaActualizacion(productoId)
                    .filter(Producto::isActivo)
                    .orElseThrow(() -> new RecursoNoEncontradoException(
                            "El producto con id " + productoId + " no existe o no está disponible."));

            int cantidadSolicitada = cantidadesPorProducto.get(productoId);
            int stockDisponible = producto.getStock() != null ? producto.getStock() : 0;
            if (stockDisponible < cantidadSolicitada) {
                throw new ReglaNegocioException("Stock insuficiente para el producto '" + producto.getNombre()
                        + "'. Disponible: " + stockDisponible + ", solicitado: " + cantidadSolicitada + ".");
            }
            productosBloqueados.put(productoId, producto);
        }
        return productosBloqueados;
    }
}
