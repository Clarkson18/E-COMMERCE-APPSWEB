package com.example.E_Commerce.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * DTO de entrada para cada línea de producto incluida en la solicitud de pedido.
 */
public record ItemPedidoRequest(
        @NotNull(message = "El identificador del producto es obligatorio.")
        Long productoId,

        @NotNull(message = "La cantidad es obligatoria.")
        @Min(value = 1, message = "La cantidad mínima por producto es 1.")
        Integer cantidad) {
}
