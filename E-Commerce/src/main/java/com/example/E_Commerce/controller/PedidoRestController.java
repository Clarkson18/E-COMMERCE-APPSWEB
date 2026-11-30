package com.example.E_Commerce.controller;

import com.example.E_Commerce.dto.CrearPedidoRequest;
import com.example.E_Commerce.dto.PedidoDetalleResponse;
import com.example.E_Commerce.dto.PedidoResumenResponse;
import com.example.E_Commerce.security.UsuarioAutenticado;
import com.example.E_Commerce.service.PedidoClienteService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Controlador REST protegido con JWT para confirmar pedidos y consultar el historial del cliente.
 */
@RestController
@RequestMapping("/api/pedidos")
public class PedidoRestController {

    private final PedidoClienteService pedidoClienteService;

    public PedidoRestController(PedidoClienteService pedidoClienteService) {
        this.pedidoClienteService = pedidoClienteService;
    }

    @PostMapping
    public ResponseEntity<PedidoDetalleResponse> crear(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody CrearPedidoRequest request) {
        PedidoDetalleResponse creado = pedidoClienteService.crearPedido(usuario.id(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    @GetMapping
    public ResponseEntity<List<PedidoResumenResponse>> listar(
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok(pedidoClienteService.listarPedidosDeCliente(usuario.id()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PedidoDetalleResponse> obtenerDetalle(
            @PathVariable Long id,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok(pedidoClienteService.obtenerDetallePedidoDeCliente(id, usuario.id()));
    }
}
