package com.example.E_Commerce.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * DTO de entrada para confirmar una compra y generar un nuevo pedido.
 */
public record CrearPedidoRequest(
        @NotBlank(message = "La dirección de envío es obligatoria.")
        @Size(max = 500, message = "La dirección de envío no puede exceder 500 caracteres.")
        String direccionEnvio,

        @Size(max = 50, message = "El método de pago no puede exceder 50 caracteres.")
        String metodoPago,

        @NotEmpty(message = "El pedido debe incluir al menos un producto.")
        List<@NotNull(message = "El ítem del pedido no puede ser nulo.") @Valid ItemPedidoRequest> detalles) {
}
