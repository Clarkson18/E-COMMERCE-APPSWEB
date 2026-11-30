# E-COMMERCE-APPSWEB

Aplicación de comercio electrónico multimódulo desarrollada con **Java 21**, **Spring Boot 4.1.1**, **Thymeleaf**, **Spring Security (JWT)**, **Spring Data JPA** y **MySQL**.

## Estructura de módulos

| Módulo | Puerto | Responsabilidad |
| --- | --- | --- |
| `E-Commerce/` | `8080` | Storefront público (Thymeleaf + JavaScript ES Modules con `fetch` y `localStorage`) y API REST de clientes protegida con JWT *stateless*. |
| `E-Commerce-Admin/` | `8081` | Panel administrativo independiente con sesión HTTP propia (`ADMINSESSION`). |
| `E-Commerce-Dominio/` | — | Biblioteca JAR compartida con las entidades JPA del modelo (`Usuario`, `RolUsuario`, `Producto`, `Pedido`, `EstadoPedido`, `DetallePedido`, `Resenia`). |

## Tecnologías utilizadas

- **Lenguaje y construcción:** Java 21, Maven multimódulo con Maven Wrapper (`mvnw` / `mvnw.cmd`).
- **Backend:** Spring Boot `4.1.1` (`spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, `spring-boot-starter-security`, `spring-boot-starter-validation`, `spring-boot-starter-thymeleaf`), Lombok e Hibernate.
- **Seguridad API REST:** JSON Web Tokens con `jjwt` `0.12.6` (`HS256`), filtro *stateless* `JwtAuthenticationFilter` y manejo centralizado de errores en JSON mediante `@RestControllerAdvice` (`GlobalExceptionHandler`).
- **Frontend del storefront:** HTML5 + CSS3, plantillas Thymeleaf, módulos JavaScript (`ES Modules`) con `fetch`, carrito persistido en `localStorage` y manejo de sesión Bearer JWT.
- **Bases de datos y pruebas:** MySQL (`mysql-connector-j`) para ejecución local; H2 en memoria (`MODE=MySQL`), JUnit 5 y MockMvc para pruebas automatizadas.

## Requisitos de instalación

- **JDK 21** (`java -version` debe reportar versión 21; si tienes varias versiones instaladas, configura `JAVA_HOME` apuntando al JDK 21).
- **MySQL Server** instalado y en ejecución en `localhost:3306`, con un usuario que pueda crear y modificar tablas.
- **IntelliJ IDEA**, NetBeans u otro IDE compatible con Java y Maven (opcional si ejecutas desde terminal).
- **Postman** (opcional, para importar y probar la colección de la API REST).
- Conexión a internet para descargar dependencias de Maven en la primera ejecución (el proyecto ya incluye Maven Wrapper).

## 1. Preparar la base de datos

La configuración predeterminada utiliza:

| Propiedad | Valor |
| --- | --- |
| Servidor | `localhost` |
| Puerto | `3306` |
| Base de datos | `ecommerce` |
| Usuario | `root` |

Al iniciar, la aplicación intenta crear el esquema `ecommerce` (`createDatabaseIfNotExist=true`) y genera/actualiza las tablas mediante `spring.jpa.hibernate.ddl-auto=update` (configuración para desarrollo). Si tu usuario no tiene permiso para crear esquemas, créalo manualmente en MySQL:

```sql
CREATE DATABASE IF NOT EXISTS ecommerce;
```

## 2. Configurar credenciales y propiedades (`application-local.properties` / variables de entorno)

Crea el archivo `application-local.properties` dentro de `E-Commerce/`, al mismo nivel que `E-Commerce/pom.xml` (está excluido en `.gitignore` para no subir secretos):

```text
E-Commerce/
├── pom.xml
├── application-local.properties
└── src/
```

Ejemplo de contenido recomendado:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/ecommerce?serverTimezone=UTC&createDatabaseIfNotExist=true
spring.datasource.username=root
spring.datasource.password=TU_CONTRASENA_MYSQL

# Clave secreta HMAC-SHA256 de al menos 32 bytes UTF-8 para firmar JWT
app.jwt.secret=cambia-esta-clave-por-un-secreto-de-al-menos-32-bytes-utf8
app.jwt.expiration-ms=86400000

# Semilla inicial condicional (solo inserta si las tablas de tienda están vacías)
app.datos-iniciales.habilitado=true
```

> En Windows, asegúrate de que el archivo no quede guardado como `application-local.properties.txt`.

Como alternativa a `application-local.properties`, `E-Commerce/src/main/resources/application.properties` acepta las siguientes variables de entorno:

| Variable de entorno | Propiedad equivalente | Valor por defecto |
| --- | --- | --- |
| `DB_URL` | `spring.datasource.url` | `jdbc:mysql://localhost:3306/ecommerce?serverTimezone=UTC&createDatabaseIfNotExist=true` |
| `DB_USERNAME` | `spring.datasource.username` | `root` |
| `DB_PASSWORD` | `spring.datasource.password` | `root` |
| `JWT_SECRET` | `app.jwt.secret` | Clave local de desarrollo (>= 32 bytes) |
| `JWT_EXPIRATION_MS` | `app.jwt.expiration-ms` | `86400000` (24 horas) |
| `SEED_DATOS_INICIALES` | `app.datos-iniciales.habilitado` | `true` |

Para el panel administrativo (`E-Commerce-Admin/`), crea `E-Commerce-Admin/application-local.properties` con las mismas credenciales de MySQL; para registrar el primer usuario `ADMIN` en el arranque inicial, agrega temporalmente `app.admin-inicial.habilitado=true`, `app.admin-inicial.email` y `app.admin-inicial.password` (mínimo 12 caracteres) y retíralas después del primer inicio.

## 3. Datos semilla condicionales y credenciales de prueba

Al arrancar `E-Commerce`, el componente `DatosInicialesConfig` (`InicializadorDatosMock`) carga datos iniciales de demostración **únicamente si la base de datos está vacía** (verifica `countByRol(CLIENTE) == 0`, `productos.count() == 0`, `resenias.count() == 0` y `pedidos.count() == 0`):

- No duplica datos existentes si reinicias el servidor.
- No altera ni sobreescribe cuentas con rol `ADMIN`.
- Puedes desactivar este comportamiento definiendo `app.datos-iniciales.habilitado=false` o `SEED_DATOS_INICIALES=false`.

Cuando la semilla se ejecuta sobre una base vacía, crea **5 productos activos**, **3 reseñas iniciales**, **1 pedido histórico en estado `ENTREGADO`** y las siguientes cuentas de cliente:

| Rol | Correo | Contraseña | Notas |
| --- | --- | --- | --- |
| `CLIENTE` (demo principal) | `cliente.demo@ecommerce.com` | `ClienteDemo123` | `Juan Roaro` — cuenta con reseñas y 1 pedido de ejemplo (`ENTREGADO`). |
| `CLIENTE` (secundario) | `maria.lopez@ecommerce.com` | `ClienteDemo123` | `María López` — cuenta secundaria para validar aislamiento de pedidos y reseñas. |
| `ADMIN` (`E-Commerce-Admin`) | Configurable vía `app.admin-inicial.*` | Configurable en local | Definir en `E-Commerce-Admin/application-local.properties` al inicializar la base por primera vez. |

## 4. Instrucciones para ejecutar

### Desde IntelliJ IDEA

1. Abre el `pom.xml` **de la raíz** como proyecto Maven (**Add as Maven Project**). Maven importará `E-Commerce-Dominio`, `E-Commerce` y `E-Commerce-Admin`.
2. En **File → Project Structure**, selecciona **JDK 21** como Project SDK (y como JRE de Maven).
3. Abre `E-Commerce/src/main/java/com/example/E_Commerce/ECommerceApplication.java` y ejecuta `main`.
   - Usa `E-Commerce/` (o la raíz del repositorio) como **Working directory**.
4. Cuando la consola muestre `Started ECommerceApplication`, abre en el navegador:
   - Storefront: **http://localhost:8080**
5. *(Opcional)* Para ejecutar también el panel administrativo, inicia `ECommerceAdminApplication` (`http://localhost:8081/admin/login`).

### Desde la terminal

Primero construye e instala los tres módulos desde la **raíz del repositorio** (asegurando Java 21):

```bash
# Linux o macOS
bash mvnw clean install
```

```powershell
# Windows (PowerShell)
.\mvnw.cmd clean install
```

Después entra a `E-Commerce/` e inicia el servidor de la tienda:

```bash
# Linux o macOS (dentro de E-Commerce/)
bash mvnw spring-boot:run
```

```powershell
# Windows (dentro de E-Commerce/)
.\mvnw.cmd spring-boot:run
```

Detén el servidor con `Ctrl+C`.

## 5. API REST de clientes y Collection de Postman

### Endpoints principales

| Método y ruta | Acceso | Descripción |
| --- | --- | --- |
| `POST /api/usuarios` | Público | Registro de nuevo cliente (`201 Created`). |
| `POST /api/sesiones` | Público | Inicio de sesión y emisión de JWT `Bearer` (`200 OK`). |
| `GET /api/perfil` | **JWT (`CLIENTE`)** | Consulta del perfil del cliente autenticado. |
| `PUT /api/perfil` | **JWT (`CLIENTE`)** | Actualización de perfil (devuelve `X-New-Token` y `tokenRenovado` si cambia el correo). |
| `GET /api/productos` | Público | Catálogo activo con filtros `nombre`, `precioMaximo` y `orden` (`asc`/`desc`). |
| `GET /api/productos/{id}` | Público | Detalle del producto activo con `calificacionPromedio` y `totalResenias`. |
| `GET /api/productos/{id}/resenias` | Público | Listado de reseñas del producto (sin exponer datos privados del autor). |
| `POST /api/productos/{id}/resenias` | **JWT (`CLIENTE`)** | Publicación de reseña (`calificacion` 1–5 y `comentario`). |
| `POST /api/pedidos` | **JWT (`CLIENTE`)** | Checkout transaccional con descuento de stock y snapshot de precios (`201 Created`). |
| `GET /api/pedidos` | **JWT (`CLIENTE`)** | Historial de pedidos del cliente autenticado. |
| `GET /api/pedidos/{id}` | **JWT (`CLIENTE`)** | Detalle/comprobante de pedido propio (anti-IDOR: `403` si pertenece a otro usuario). |

### Probar con Postman

El repositorio incluye la colección exportada (formato v2.1) y un archivo de entorno opcional:

- Colección: [postman/Coleccion-API-Tienda-E-Commerce.postman_collection.json](postman/Coleccion-API-Tienda-E-Commerce.postman_collection.json)
- Entorno local (opcional): [postman/Entorno-Local-E-Commerce.postman_environment.json](postman/Entorno-Local-E-Commerce.postman_environment.json)

Pasos de uso en Postman:

1. Importa `postman/Coleccion-API-Tienda-E-Commerce.postman_collection.json` (y si lo deseas, `postman/Entorno-Local-E-Commerce.postman_environment.json`).
2. Verifica que la variable `urlBase` sea `http://localhost:8080` y que el servidor `E-Commerce` esté ejecutándose.
3. Ejecuta **`1. Clientes y Autenticación → Iniciar sesión y capturar JWT (POST /api/sesiones)`**. El script de prueba guarda automáticamente el JWT en la variable `tokenJwt`.
4. Ejecuta **`2. Catálogo y Reseñas → Listar productos activos (GET /api/productos)`** para capturar automáticamente un `productoId` activo.
5. Ejecuta el resto de peticiones protegidas (`GET/PUT /api/perfil`, `POST /api/productos/{id}/resenias`, `POST /api/pedidos`, `GET /api/pedidos`, `GET /api/pedidos/{id}`): todas heredan la autenticación Bearer de la colección y envían automáticamente el header `Authorization: Bearer {{tokenJwt}}`.

## 6. Ejecutar las pruebas automatizadas

Desde la **raíz del repositorio** (compila `E-Commerce-Dominio` y ejecuta la suite de `E-Commerce` y `E-Commerce-Admin` con H2 en memoria, sin modificar MySQL):

```bash
# Linux o macOS (con JDK 21 activo)
bash mvnw test
```

```powershell
# Windows (PowerShell)
.\mvnw.cmd test
```

En Linux, si tu sistema tiene otro JDK predeterminado en `PATH`:

```bash
JAVA_HOME=/usr/lib/jvm/java-21-openjdk bash mvnw test
```

## Verificar las tablas en MySQL

En MySQL Workbench actualiza **Schemas → ecommerce → Tables**, o ejecuta:

```sql
USE ecommerce;
SHOW TABLES;
```

Deben aparecer `usuarios`, `productos`, `pedidos`, `detalles_pedido` y `resenias`.

## Problemas frecuentes

- **Errores de Lombok o compilación en Java:** verifica que tanto tu terminal (`java -version` / `JAVA_HOME`) como IntelliJ usen **JDK 21**.
- **No aparece el botón para ejecutar en IntelliJ:** importa el `pom.xml` raíz como proyecto Maven y espera a que termine la sincronización.
- **Access denied for user:** revisa usuario y contraseña en `E-Commerce/application-local.properties`, el nombre exacto del archivo y la carpeta de trabajo.
- **No se puede conectar a la base:** confirma que el servicio MySQL esté iniciado y escuchando en `localhost:3306`.
- **Puerto 8080 ocupado:** detén la otra instancia o agrega `server.port=8082` en `application-local.properties` (y actualiza `urlBase` en Postman si corresponde; el puerto `8081` corresponde al panel administrativo).
- **Error `401` al probar rutas protegidas en Postman:** ejecuta primero `POST /api/sesiones` para poblar `tokenJwt`, o registra una cuenta activa si desactivaste la semilla inicial.
