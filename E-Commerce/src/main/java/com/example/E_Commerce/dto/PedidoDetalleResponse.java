package com.example.E_Commerce.dto;

import com.example.E_Commerce.model.Pedido;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * DTO de salida con el comprobante y detalles completos de un pedido del cliente.
 */
public record PedidoDetalleResponse(
        Long id,
        LocalDateTime fecha,
        String direccionEnvio,
        String destinatario,
        String estado,
        List<DetallePedidoResponse> detalles,
        BigDecimal total) {

    public static PedidoDetalleResponse desdeEntidad(Pedido pedido) {
        List<DetallePedidoResponse> lineas = pedido.getDetalles().stream()
                .map(DetallePedidoResponse::desdeEntidad)
                .toList();
        return new PedidoDetalleResponse(
                pedido.getId(),
                pedido.getFecha(),
                pedido.getDireccionEnvio(),
                pedido.getUsuario().getNombre(),
                pedido.getEstado().name(),
                lineas,
                pedido.getTotal());
    }
}
