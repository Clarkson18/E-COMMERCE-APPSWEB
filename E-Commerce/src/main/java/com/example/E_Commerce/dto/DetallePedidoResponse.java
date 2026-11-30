package com.example.E_Commerce.dto;

import com.example.E_Commerce.model.DetallePedido;

import java.math.BigDecimal;

/**
 * DTO de salida con el detalle de cada producto comprado y su precio unitario histórico.
 */
public record DetallePedidoResponse(
        Long id,
        Long productoId,
        String productoNombre,
        String productoImagenUrl,
        Integer cantidad,
        BigDecimal precioUnitario,
        BigDecimal subtotal) {

    public static DetallePedidoResponse desdeEntidad(DetallePedido detalle) {
        return new DetallePedidoResponse(
                detalle.getId(),
                detalle.getProducto().getId(),
                detalle.getProducto().getNombre(),
                detalle.getProducto().getImagenUrl(),
                detalle.getCantidad(),
                detalle.getPrecioUnitario(),
                detalle.getSubtotal());
    }
}
