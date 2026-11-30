package com.example.E_Commerce.dto;

import com.example.E_Commerce.model.DetallePedido;
import com.example.E_Commerce.model.Pedido;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTO de salida resumido para el historial de pedidos del cliente autenticado.
 */
public record PedidoResumenResponse(
        Long id,
        LocalDateTime fecha,
        BigDecimal total,
        String estado,
        int totalArticulos) {

    public static PedidoResumenResponse desdeEntidad(Pedido pedido) {
        int articulos = pedido.getDetalles().stream()
                .mapToInt(DetallePedido::getCantidad)
                .sum();
        return new PedidoResumenResponse(
                pedido.getId(),
                pedido.getFecha(),
                pedido.getTotal(),
                pedido.getEstado().name(),
                articulos);
    }
}
