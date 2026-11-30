package com.example.E_Commerce;

import com.example.E_Commerce.dto.CrearPedidoRequest;
import com.example.E_Commerce.dto.ItemPedidoRequest;
import com.example.E_Commerce.model.Producto;
import com.example.E_Commerce.model.RolUsuario;
import com.example.E_Commerce.model.Usuario;
import com.example.E_Commerce.repository.PedidoRepository;
import com.example.E_Commerce.repository.ProductoRepository;
import com.example.E_Commerce.repository.ReseniaRepository;
import com.example.E_Commerce.repository.UsuarioRepository;
import com.example.E_Commerce.security.JwtService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ModuloPedidosCheckoutTests {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JsonMapper jsonMapper;

    @Autowired
    private PedidoRepository pedidos;

    @Autowired
    private ProductoRepository productos;

    @Autowired
    private ReseniaRepository resenias;

    @Autowired
    private UsuarioRepository usuarios;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @BeforeEach
    void limpiarAntes() {
        resenias.deleteAll();
        pedidos.deleteAll();
        productos.deleteAll();
        usuarios.deleteAll();
    }

    @AfterEach
    void limpiarDespues() {
        resenias.deleteAll();
        pedidos.deleteAll();
        productos.deleteAll();
        usuarios.deleteAll();
    }

    private Producto crearProducto(String nombre, String precio, int stock, boolean activo) {
        Producto p = new Producto();
        p.setNombre(nombre);
        p.setDescripcion("Descripción de " + nombre);
        p.setPrecio(new BigDecimal(precio));
        p.setStock(stock);
        p.setImagenUrl("/imgs/focos.webp");
        p.setActivo(activo);
        return productos.save(p);
    }

    private Usuario crearUsuario(String nombre, String email, RolUsuario rol, boolean activo) {
        Usuario u = new Usuario();
        u.setNombre(nombre);
        u.setEmail(email);
        u.setTelefono("6441234567");
        u.setDireccion("ITSON, Av. Kino #205");
        u.setContrasenia(passwordEncoder.encode("ClavePrueba123"));
        u.setRol(rol);
        u.setActivo(activo);
        return usuarios.save(u);
    }

    @Test
    void creaPedidoExitosoDescuentaStockConsolidaItemsYConservaPrecioSnapshot() throws Exception {
        Usuario cliente = crearUsuario("Ramón Zamudio", "ramon@example.com", RolUsuario.CLIENTE, true);
        String token = jwtService.generarToken(cliente);

        Producto escaner = crearProducto("Escáner OBD2", "500.00", 5, true);
        Producto focos = crearProducto("Kit Focos LED", "150.50", 3, true);

        CrearPedidoRequest req = new CrearPedidoRequest(
                "  ITSON, Av. Kino y Antonio Caso #205  ",
                "VISA",
                List.of(
                        new ItemPedidoRequest(escaner.getId(), 1),
                        new ItemPedidoRequest(focos.getId(), 2),
                        new ItemPedidoRequest(escaner.getId(), 1)));

        MvcResult resultado = mvc.perform(post("/api/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.estado").value("PENDIENTE"))
                .andExpect(jsonPath("$.destinatario").value("Ramón Zamudio"))
                .andExpect(jsonPath("$.direccionEnvio").value("ITSON, Av. Kino y Antonio Caso #205"))
                .andExpect(jsonPath("$.detalles", hasSize(2)))
                .andExpect(jsonPath("$.detalles[0].productoId").value(escaner.getId()))
                .andExpect(jsonPath("$.detalles[0].cantidad").value(2))
                .andExpect(jsonPath("$.detalles[0].precioUnitario").value(500.00))
                .andExpect(jsonPath("$.detalles[0].subtotal").value(1000.00))
                .andExpect(jsonPath("$.detalles[1].productoId").value(focos.getId()))
                .andExpect(jsonPath("$.detalles[1].cantidad").value(2))
                .andExpect(jsonPath("$.detalles[1].precioUnitario").value(150.50))
                .andExpect(jsonPath("$.detalles[1].subtotal").value(301.00))
                .andExpect(jsonPath("$.total").value(1301.00))
                .andExpect(content().string(not(containsString("contrasenia"))))
                .andReturn();

        long pedidoId = jsonMapper.readTree(resultado.getResponse().getContentAsString()).get("id").asLong();

        assertEquals(3, productos.findById(escaner.getId()).orElseThrow().getStock());
        assertEquals(1, productos.findById(focos.getId()).orElseThrow().getStock());

        escaner.setPrecio(new BigDecimal("999.00"));
        productos.save(escaner);

        mvc.perform(get("/api/pedidos/{id}", pedidoId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(pedidoId))
                .andExpect(jsonPath("$.detalles[0].precioUnitario").value(500.00))
                .andExpect(jsonPath("$.total").value(1301.00));

        mvc.perform(get("/api/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(pedidoId))
                .andExpect(jsonPath("$[0].estado").value("PENDIENTE"))
                .andExpect(jsonPath("$[0].total").value(1301.00))
                .andExpect(jsonPath("$[0].totalArticulos").value(4));
    }

    @Test
    void rechazaValidacionesProductoInactivoOFaltaDeStockConRollbackCompleto() throws Exception {
        Usuario cliente = crearUsuario("Cliente Pruebas", "pruebas@example.com", RolUsuario.CLIENTE, true);
        String token = jwtService.generarToken(cliente);

        Producto disponible = crearProducto("Producto Disponible", "200.00", 5, true);
        Producto escaso = crearProducto("Producto Escaso", "100.00", 1, true);
        Producto inactivo = crearProducto("Producto Inactivo", "80.00", 10, false);

        CrearPedidoRequest cabeceraInvalida = new CrearPedidoRequest("   ", "VISA", List.of());
        mvc.perform(post("/api/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(cabeceraInvalida)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.erroresValidacion.direccionEnvio").isNotEmpty())
                .andExpect(jsonPath("$.erroresValidacion.detalles").isNotEmpty());

        CrearPedidoRequest itemInvalido = new CrearPedidoRequest(
                "Calle 10",
                "VISA",
                List.of(new ItemPedidoRequest(null, 0)));
        mvc.perform(post("/api/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(itemInvalido)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.erroresValidacion['detalles[0].productoId']").isNotEmpty())
                .andExpect(jsonPath("$.erroresValidacion['detalles[0].cantidad']").isNotEmpty());

        CrearPedidoRequest sinStockEnSegundo = new CrearPedidoRequest(
                "Calle 10",
                "VISA",
                List.of(
                        new ItemPedidoRequest(disponible.getId(), 2),
                        new ItemPedidoRequest(escaso.getId(), 3)));
        mvc.perform(post("/api/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(sinStockEnSegundo)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.mensaje", containsString("Stock insuficiente")));

        assertEquals(5, productos.findById(disponible.getId()).orElseThrow().getStock());
        assertEquals(1, productos.findById(escaso.getId()).orElseThrow().getStock());
        assertEquals(0, pedidos.count());

        CrearPedidoRequest conInactivo = new CrearPedidoRequest(
                "Calle 10",
                "VISA",
                List.of(
                        new ItemPedidoRequest(disponible.getId(), 1),
                        new ItemPedidoRequest(inactivo.getId(), 1)));
        mvc.perform(post("/api/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(conInactivo)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        CrearPedidoRequest conInexistente = new CrearPedidoRequest(
                "Calle 10",
                "VISA",
                List.of(new ItemPedidoRequest(999999L, 1)));
        mvc.perform(post("/api/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(conInexistente)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        assertEquals(5, productos.findById(disponible.getId()).orElseThrow().getStock());
        assertEquals(0, pedidos.count());
    }

    @Test
    void exigeJwtClienteActivoEnTodasLasRutasDePedidos() throws Exception {
        Producto producto = crearProducto("Producto", "100.00", 5, true);
        Usuario inactivo = crearUsuario("Inactivo", "inactivo@example.com", RolUsuario.CLIENTE, false);
        Usuario admin = crearUsuario("Admin", "admin@example.com", RolUsuario.ADMIN, true);

        String tokenInactivo = jwtService.generarToken(inactivo);
        String tokenAdmin = jwtService.generarToken(admin);

        String payload = jsonMapper.writeValueAsString(new CrearPedidoRequest(
                "Calle 10",
                "VISA",
                List.of(new ItemPedidoRequest(producto.getId(), 1))));

        mvc.perform(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content(payload))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
        mvc.perform(get("/api/pedidos"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
        mvc.perform(get("/api/pedidos/1"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        for (String tokenBloqueado : List.of(tokenInactivo, tokenAdmin)) {
            mvc.perform(post("/api/pedidos")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenBloqueado)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(payload))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.status").value(403));
            mvc.perform(get("/api/pedidos")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenBloqueado))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.status").value(403));
            mvc.perform(get("/api/pedidos/1")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenBloqueado))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.status").value(403));
        }
    }

    @Test
    void aislaHistorialPorClienteYBloqueaAccesoAPedidoDeOtroUsuarioAntiIdor() throws Exception {
        Usuario clienteA = crearUsuario("Cliente A", "cliente.a@example.com", RolUsuario.CLIENTE, true);
        Usuario clienteB = crearUsuario("Cliente B", "cliente.b@example.com", RolUsuario.CLIENTE, true);
        String tokenA = jwtService.generarToken(clienteA);
        String tokenB = jwtService.generarToken(clienteB);

        Producto producto = crearProducto("Bujías de Iridio", "300.00", 10, true);

        long pedidoA1 = crearPedidoViaApi(tokenA, producto.getId(), 1, "Dirección A1");
        long pedidoA2 = crearPedidoViaApi(tokenA, producto.getId(), 2, "Dirección A2");
        long pedidoB1 = crearPedidoViaApi(tokenB, producto.getId(), 1, "Dirección B1");

        mvc.perform(get("/api/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].id").value(pedidoA2))
                .andExpect(jsonPath("$[1].id").value(pedidoA1));

        mvc.perform(get("/api/pedidos/{id}", pedidoB1)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mvc.perform(get("/api/pedidos/{id}", 999999L)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    private long crearPedidoViaApi(String token, Long productoId, int cantidad, String direccion) throws Exception {
        CrearPedidoRequest req = new CrearPedidoRequest(
                direccion,
                "VISA",
                List.of(new ItemPedidoRequest(productoId, cantidad)));
        MvcResult result = mvc.perform(post("/api/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return jsonMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    }
}
