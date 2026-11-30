package com.example.E_Commerce;

import com.example.E_Commerce.config.DatosInicialesConfig.InicializadorDatosMock;
import com.example.E_Commerce.dto.CrearSesionRequest;
import com.example.E_Commerce.model.RolUsuario;
import com.example.E_Commerce.model.Usuario;
import com.example.E_Commerce.repository.PedidoRepository;
import com.example.E_Commerce.repository.ProductoRepository;
import com.example.E_Commerce.repository.ReseniaRepository;
import com.example.E_Commerce.repository.UsuarioRepository;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.json.JsonMapper;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.datos-iniciales.habilitado=true")
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class DatosInicialesYStorefrontTests {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JsonMapper jsonMapper;

    @Autowired
    private InicializadorDatosMock inicializadorDatosMock;

    @Autowired
    private UsuarioRepository usuarios;

    @Autowired
    private ProductoRepository productos;

    @Autowired
    private ReseniaRepository resenias;

    @Autowired
    private PedidoRepository pedidos;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @AfterAll
    void limpiarAlFinal() {
        resenias.deleteAll();
        pedidos.deleteAll();
        productos.deleteAll();
        usuarios.deleteAll();
    }

    @Test
    void semillaCondicionalInsertaSoloCuandoEstaVacioYRespetaCuentasAdmin() throws Exception {
        assertEquals(2, usuarios.countByRol(RolUsuario.CLIENTE));
        assertEquals(5, productos.count());
        assertEquals(3, resenias.count());
        assertEquals(1, pedidos.count());

        Usuario admin = new Usuario();
        admin.setNombre("Admin Demo");
        admin.setEmail("admin.semilla@ecommerce.com");
        admin.setContrasenia(passwordEncoder.encode("ClaveAdminSegura123"));
        admin.setRol(RolUsuario.ADMIN);
        admin.setActivo(true);
        usuarios.save(admin);

        inicializadorDatosMock.inicializarSiVacio();

        assertEquals(2, usuarios.countByRol(RolUsuario.CLIENTE));
        assertEquals(3, usuarios.count());
        assertEquals(5, productos.count());
        assertEquals(3, resenias.count());
        assertEquals(1, pedidos.count());
        assertTrue(usuarios.findByEmailIgnoreCase("admin.semilla@ecommerce.com")
                .map(u -> u.getRol() == RolUsuario.ADMIN && u.isActivo())
                .orElse(false));

        MvcResult loginResult = mvc.perform(post("/api/sesiones")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(
                                new CrearSesionRequest("cliente.demo@ecommerce.com", "ClienteDemo123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.usuario.email").value("cliente.demo@ecommerce.com"))
                .andReturn();

        String token = jsonMapper.readTree(loginResult.getResponse().getContentAsString())
                .get("token")
                .asString();

        mvc.perform(get("/api/pedidos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].estado").value("ENTREGADO"));
    }

    @Test
    void vistasStorefrontLogoYScriptsJsResponden200() throws Exception {
        String[] rutasHtml = {
                "/", "/index", "/catalogo", "/detallesProducto", "/crearResenia",
                "/carrito", "/procesoPago", "/pagoConfirmado", "/pedidos",
                "/login", "/register", "/perfilUsuario"
        };
        for (String ruta : rutasHtml) {
            mvc.perform(get(ruta)).andExpect(status().isOk());
        }

        String[] imagenes = {
                "/imgs/Logo_completo.png", "/imgs/focos.webp",
                "/imgs/frenos.svg", "/imgs/amortiguador.svg", "/imgs/filtros.svg", "/imgs/bujias.svg"
        };
        for (String imagen : imagenes) {
            mvc.perform(get(imagen)).andExpect(status().isOk());
        }

        String[] scriptsJs = {
                "/js/api.js", "/js/carrito-storage.js", "/js/sesion-ui.js",
                "/js/paginas/index.js", "/js/paginas/login.js", "/js/paginas/registro.js",
                "/js/paginas/perfil.js", "/js/paginas/catalogo.js", "/js/paginas/detalle-producto.js",
                "/js/paginas/crear-resenia.js", "/js/paginas/carrito.js", "/js/paginas/proceso-pago.js",
                "/js/paginas/pago-confirmado.js", "/js/paginas/pedidos.js"
        };
        for (String script : scriptsJs) {
            mvc.perform(get(script)).andExpect(status().isOk());
        }

        mvc.perform(get("/adminPrincipal"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("http://localhost:8081/admin"));
    }
}
