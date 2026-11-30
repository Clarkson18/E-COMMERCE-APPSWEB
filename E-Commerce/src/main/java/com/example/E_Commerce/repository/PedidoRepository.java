package com.example.E_Commerce.repository;

import com.example.E_Commerce.model.Pedido;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    @EntityGraph(attributePaths = { "detalles" })
    List<Pedido> findByUsuarioIdOrderByFechaDescIdDesc(Long usuarioId);

    @EntityGraph(attributePaths = { "usuario", "detalles", "detalles.producto" })
    Optional<Pedido> findWithDetallesById(Long id);
}
