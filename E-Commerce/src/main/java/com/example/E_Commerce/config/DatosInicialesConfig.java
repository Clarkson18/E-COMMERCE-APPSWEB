package com.example.E_Commerce.config;

import com.example.E_Commerce.model.DetallePedido;
import com.example.E_Commerce.model.EstadoPedido;
import com.example.E_Commerce.model.Pedido;
import com.example.E_Commerce.model.Producto;
import com.example.E_Commerce.model.Resenia;
import com.example.E_Commerce.model.RolUsuario;
import com.example.E_Commerce.model.Usuario;
import com.example.E_Commerce.repository.PedidoRepository;
import com.example.E_Commerce.repository.ProductoRepository;
import com.example.E_Commerce.repository.ReseniaRepository;
import com.example.E_Commerce.repository.UsuarioRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Configuración de semilla condicional de datos de demostración cuando la base está vacía.
 */
@Configuration
@ConditionalOnProperty(name = "app.datos-iniciales.habilitado", havingValue = "true", matchIfMissing = true)
public class DatosInicialesConfig {

    @Component
    @ConditionalOnProperty(name = "app.datos-iniciales.habilitado", havingValue = "true", matchIfMissing = true)
    public static class InicializadorDatosMock implements CommandLineRunner {

        private final UsuarioRepository usuarios;
        private final ProductoRepository productos;
        private final ReseniaRepository resenias;
        private final PedidoRepository pedidos;
        private final PasswordEncoder passwordEncoder;

        public InicializadorDatosMock(
                UsuarioRepository usuarios,
                ProductoRepository productos,
                ReseniaRepository resenias,
                PedidoRepository pedidos,
                PasswordEncoder passwordEncoder) {
            this.usuarios = usuarios;
            this.productos = productos;
            this.resenias = resenias;
            this.pedidos = pedidos;
            this.passwordEncoder = passwordEncoder;
        }

        @Override
        @Transactional
        public void run(String... args) {
            inicializarSiVacio();
        }

        @Transactional
        public void inicializarSiVacio() {
            if (usuarios.countByRol(RolUsuario.CLIENTE) == 0) {
                crearClienteSiNoExiste(
                        "Juan Roaro",
                        "cliente.demo@ecommerce.com",
                        "ClienteDemo123",
                        "6441234567",
                        "ITSON, Av. Kino y Antonio Caso #205, Cd. Obregón");
                crearClienteSiNoExiste(
                        "María López",
                        "maria.lopez@ecommerce.com",
                        "ClienteDemo123",
                        "6449876543",
                        "Calle Guerrero #410, Centro, Cd. Obregón");
            }

            if (productos.count() == 0) {
                crearProducto(
                        "Kit de Faros Auto LED H4 H7 18000lm",
                        "Kit de faros LED automotrices luz alta y baja 80W 6500K de alta luminosidad con disipador de aluminio.",
                        "392.00",
                        20,
                        "/imgs/focos.webp");
                crearProducto(
                        "Juego de Discos Perforados y Balatas Cerámicas",
                        "Kit delantero de discos ventilados perforados y balatas cerámicas de bajo polvo para frenado de alto desempeño.",
                        "1850.00",
                        12,
                        "/imgs/frenos.svg");
                crearProducto(
                        "Amortiguadores de Gas Delanteros (Par)",
                        "Par de amortiguadores presurizados con gas nitrógeno y resorte helicoidal reforzado para mayor estabilidad.",
                        "2490.00",
                        8,
                        "/imgs/amortiguador.svg");
                crearProducto(
                        "Kit de Afinación: Filtro de Aire y Aceite",
                        "Paquete de mantenimiento preventivo con filtro de aire de alto flujo y filtro de aceite sintético.",
                        "540.00",
                        25,
                        "/imgs/filtros.svg");
                crearProducto(
                        "Juego de 4 Bujías de Iridio Laser",
                        "Juego de 4 bujías con electrodo central de iridio fino para arranque inmediato y ahorro de combustible.",
                        "780.00",
                        18,
                        "/imgs/bujias.svg");
            }

            List<Producto> listaProductos = productos.findAll();
            Optional<Usuario> clientePrincipal = usuarios.findByEmailIgnoreCase("cliente.demo@ecommerce.com")
                    .filter(u -> u.getRol() == RolUsuario.CLIENTE);
            Optional<Usuario> segundoCliente = usuarios.findByEmailIgnoreCase("maria.lopez@ecommerce.com")
                    .filter(u -> u.getRol() == RolUsuario.CLIENTE);

            if (resenias.count() == 0 && !listaProductos.isEmpty() && clientePrincipal.isPresent()) {
                Usuario autor1 = clientePrincipal.get();
                Usuario autor2 = segundoCliente.orElse(autor1);
                Producto primero = listaProductos.getFirst();
                crearResenia(
                        autor1,
                        primero,
                        5,
                        "Iluminación blanca muy potente en carretera y fáciles de instalar.",
                        LocalDateTime.now().minusDays(2));
                crearResenia(
                        autor2,
                        primero,
                        4,
                        "Excelente corte de luz sin deslumbrar y buen disipador térmico.",
                        LocalDateTime.now().minusDays(1));
                if (listaProductos.size() > 1) {
                    crearResenia(
                            autor1,
                            listaProductos.get(1),
                            5,
                            "Frenado firme, silencioso y sin dejar polvo negro en los rines.",
                            LocalDateTime.now().minusHours(12));
                }
            }

            if (pedidos.count() == 0 && clientePrincipal.isPresent() && listaProductos.size() >= 2) {
                Usuario comprador = clientePrincipal.get();
                Pedido pedido = new Pedido();
                pedido.setUsuario(comprador);
                pedido.setFecha(LocalDateTime.now().minusDays(3));
                pedido.setEstado(EstadoPedido.ENTREGADO);
                pedido.setDireccionEnvio(comprador.getDireccion());

                DetallePedido d1 = new DetallePedido();
                d1.setProducto(listaProductos.get(0));
                d1.setCantidad(1);
                d1.setPrecioUnitario(listaProductos.get(0).getPrecio());
                pedido.agregarDetalle(d1);

                DetallePedido d2 = new DetallePedido();
                d2.setProducto(listaProductos.get(1));
                d2.setCantidad(2);
                d2.setPrecioUnitario(listaProductos.get(1).getPrecio());
                pedido.agregarDetalle(d2);

                pedidos.save(pedido);
            }
        }

        private void crearClienteSiNoExiste(
                String nombre,
                String email,
                String contraseniaPlana,
                String telefono,
                String direccion) {
            if (usuarios.existsByEmailIgnoreCase(email)) {
                return;
            }
            Usuario usuario = new Usuario();
            usuario.setNombre(nombre);
            usuario.setEmail(email);
            usuario.setContrasenia(passwordEncoder.encode(contraseniaPlana));
            usuario.setTelefono(telefono);
            usuario.setDireccion(direccion);
            usuario.setRol(RolUsuario.CLIENTE);
            usuario.setActivo(true);
            usuario.setFechaRegistro(LocalDateTime.now());
            usuarios.save(usuario);
        }

        private void crearProducto(
                String nombre,
                String descripcion,
                String precio,
                int stock,
                String imagenUrl) {
            Producto producto = new Producto();
            producto.setNombre(nombre);
            producto.setDescripcion(descripcion);
            producto.setPrecio(new BigDecimal(precio));
            producto.setStock(stock);
            producto.setImagenUrl(imagenUrl);
            producto.setActivo(true);
            productos.save(producto);
        }

        private void crearResenia(
                Usuario autor,
                Producto producto,
                int calificacion,
                String comentario,
                LocalDateTime fecha) {
            Resenia resenia = new Resenia();
            resenia.setUsuario(autor);
            resenia.setProducto(producto);
            resenia.setCalificacion(calificacion);
            resenia.setComentario(comentario);
            resenia.setFecha(fecha);
            resenias.save(resenia);
        }
    }
}
