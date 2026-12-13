# NEXO — Sistema de Foros en Línea

## Desarrollo Full Stack III — DSY2205
### Evaluación Sumativa Final — Semana 8

**NEXO** es una aplicación web Full Stack para participar en foros temáticos. Integra un frontend desarrollado con Angular, microservicios REST construidos con Spring Boot y persistencia en Oracle Database.

El proyecto corresponde a la evolución de las entregas anteriores del curso e incorpora comunicación entre frontend y backend, autenticación, recuperación de contraseña, gestión de publicaciones, comentarios, moderación y pruebas unitarias.

## 1. Funcionalidades principales

- Registro e inicio de sesión de usuarios.
- Recuperación y cambio de contraseña mediante un código de recuperación.
- Roles `USER` y `ADMIN` con permisos diferenciados.
- Consulta y actualización de información del usuario.
- Consulta de categorías y búsqueda de temas.
- Creación, visualización, edición y eliminación de temas y comentarios según permisos.
- Moderación administrativa de publicaciones y comentarios.
- Formularios con validaciones y mensajes para el usuario.
- Interfaz responsive, adaptable a distintos tamaños de pantalla.
- Consumo de APIs REST desde Angular.

Las cinco categorías iniciales son **Tecnología, Videojuegos, Educación, Entretenimiento y General**.

## 2. Tecnologías utilizadas

**Frontend**
- Angular 22 y TypeScript.
- HTML, CSS y Bootstrap 5.
- Angular Router, formularios y servicios HTTP.

**Backend**
- Java 21 y Spring Boot.
- Spring Web MVC, Spring Data JPA y Maven.
- APIs REST con respuestas JSON.
- Control de acceso por roles y autenticación HTTP Basic para las operaciones protegidas.
- Almacenamiento de contraseñas mediante PBKDF2 con salt.

**Datos, pruebas y herramientas**
- Oracle Database (`FREEPDB1`).
- Docker Desktop para los entornos de contenedores utilizados durante el desarrollo.
- Postman y DBeaver.
- Jasmine, Karma y ChromeHeadless para pruebas del frontend.
- SonarQube para el análisis de calidad y cobertura.
- Git, GitHub y Visual Studio Code.

## 3. Arquitectura del proyecto

El frontend Angular se comunica con los servicios del backend mediante APIs REST. Los microservicios se encargan de las operaciones relacionadas con usuarios, foros y moderación.

| Componente | Carpeta | Puerto de aplicación |
| --- | --- | --- |
| Frontend Angular | `foro-frontend/` | `4200` al usar `ng serve` sin otra configuración |
| Usuarios | `usuarios-service/usuarios-service/` | `8081` |
| Foro | `foro-service/` | `8083` |
| Moderación | `moderacion-service/` | `8084` |
| Base de datos Oracle | `database/` (scripts SQL) | `1521` |
| Arquetipo Spring Boot | `arquetipo-springboot/` | No aplica |

**Nota sobre Docker:** en el entorno de contenedores usado en el proyecto, los puertos publicados fueron Angular `8090`, usuarios `8085`, foro `8086` y moderación `8087`. Estos números corresponden al acceso desde el equipo anfitrión y no sustituyen los puertos internos de los servicios.

### usuarios-service

Administra el registro, inicio de sesión, consulta, actualización y eliminación de usuarios. También gestiona la recuperación de contraseña y el control de acceso según los roles `ADMIN` y `USER`.

### foro-service

Gestiona categorías, temas y comentarios. Permite consultar, buscar, publicar, editar y eliminar contenido, aplicando las validaciones y los permisos correspondientes. Para las operaciones autenticadas comprueba la identidad de los autores.

### moderacion-service

Concentra las operaciones de moderación del foro para el rol administrador, comunicándose con los servicios de usuarios y foro. Permite aplicar acciones administrativas sobre contenidos que incumplan las normas de participación.

### foro-frontend

Implementa la interfaz de NEXO, los formularios, las vistas de navegación y la comunicación HTTP con los microservicios. Incluye los flujos de autenticación, recuperación de contraseña, consulta de temas, participación y moderación según el rol.

## 4. Base de datos Oracle

La configuración original de desarrollo utiliza:

- Motor: Oracle Database.
- Servicio: `FREEPDB1`.
- Usuario/esquema: `FORO_APP`.
- Conexión local: `localhost:1521`.

**Tablas principales del esquema base:** `USUARIOS`, `CATEGORIAS`, `TEMAS` y `COMENTARIOS`.

**Scripts incluidos:**

- `database/DSY2205_01_estructura_bd.sql`: crea las tablas principales e inserta cinco categorías.
- `database/DSY2205_02_datos_prueba.sql`: incorpora usuarios, temas y comentarios de demostración.

Para una instalación nueva, crear primero el esquema `FORO_APP` con sus permisos, conectarse desde DBeaver y ejecutar los scripts en el orden indicado. Si existen scripts de evolución del esquema para funcionalidades posteriores, aplicarlos también antes de probarlas.

**Importante:** no volver a ejecutar el script de creación sobre una base que ya contiene esas tablas. Los scripts iniciales corresponden a la estructura base del proyecto; antes de reconstruir desde cero la versión final debe verificarse que estén incluidos los cambios de base de datos exigidos por las funcionalidades nuevas.

## 5. Requisitos previos

- JDK 21.
- Node.js y npm compatibles con la versión de Angular del proyecto.
- Oracle Database disponible y esquema `FORO_APP` preparado.
- Google Chrome para ejecutar las pruebas configuradas con Karma y ChromeHeadless.
- Maven Wrapper incluido en los microservicios o Maven instalado.

Los microservicios que se conectan a Oracle toman la contraseña desde la variable de entorno `FORO_DB_PASSWORD`. No se debe publicar la contraseña ni incorporarla a Git.

## 6. Ejecución en Windows (desarrollo local)

Abrir terminales independientes en la carpeta raíz del repositorio. En las sesiones que ejecutarán usuarios y foro, configurar previamente la variable de entorno:

```powershell
$env:FORO_DB_PASSWORD = '<contraseña-local-de-Oracle>'
```

**Terminal 1 — Usuarios**

```powershell
cd usuarios-service/usuarios-service
.\mvnw.cmd spring-boot:run
```

Servicio: `http://localhost:8081`.

**Terminal 2 — Foro**

```powershell
cd foro-service
.\mvnw.cmd spring-boot:run
```

Servicio: `http://localhost:8083`.

**Terminal 3 — Moderación**

El servicio de moderación se ejecuta por defecto en el puerto `8084`. Su configuración usa variables para localizar los otros dos servicios. Al ejecutarlos directamente en Windows con los puertos `8081` y `8083`, configurar:

```powershell
cd moderacion-service
$env:USUARIOS_SERVICE_URL = 'http://localhost:8081'
$env:FORO_SERVICE_URL = 'http://localhost:8083'
.\mvnw.cmd spring-boot:run
```

Servicio: `http://localhost:8084`.

**Terminal 4 — Frontend Angular**

```powershell
cd foro-frontend
npm install
npm start
```

Por defecto, Angular CLI utiliza `http://localhost:4200`. Comprobar que las URLs de las APIs configuradas en el frontend correspondan al entorno que se está utilizando, especialmente al cambiar entre ejecución local y Docker.

## 7. APIs REST principales

### Usuarios — Puerto 8081

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/usuarios` | Consultar usuarios |
| GET | `/api/usuarios/{id}` | Consultar usuario |
| POST | `/api/usuarios` | Registrar usuario |
| PUT | `/api/usuarios/{id}` | Actualizar usuario |
| DELETE | `/api/usuarios/{id}` | Eliminar usuario |
| POST | `/api/usuarios/login` | Iniciar sesión |

El servicio de usuarios dispone también de operaciones para solicitar y completar la recuperación de contraseña.

### Foro — Puerto 8083

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/categorias` | Listar categorías |
| GET | `/api/categorias/{id}` | Consultar categoría |
| GET | `/api/temas` | Listar temas |
| GET | `/api/temas/{id}` | Consultar tema |
| GET | `/api/temas?buscar=Java` | Buscar temas |
| GET | `/api/temas?categoriaId=1` | Filtrar por categoría |
| POST | `/api/temas` | Publicar tema |
| PUT | `/api/temas/{id}` | Editar tema |
| DELETE | `/api/temas/{id}` | Eliminar tema |
| GET | `/api/comentarios` | Listar comentarios |
| GET | `/api/comentarios/{id}` | Consultar comentario |
| GET | `/api/comentarios?temaId=1` | Consultar comentarios de un tema |
| POST | `/api/comentarios` | Crear comentario |
| PUT | `/api/comentarios/{id}` | Editar comentario |
| DELETE | `/api/comentarios/{id}` | Eliminar comentario |

Las rutas y los permisos específicos de moderación se implementan en `moderacion-service` y deben consultarse en sus controladores.

## 8. Autenticación y permisos

El sistema distingue los roles `USER` y `ADMIN`:

- `USER`: puede utilizar el foro y administrar su propio contenido, según las reglas establecidas.
- `ADMIN`: dispone de permisos adicionales para moderar publicaciones y comentarios.

Las operaciones protegidas utilizan autenticación HTTP Basic. Las contraseñas se almacenan mediante hash PBKDF2 con salt, no en texto plano. El flujo de recuperación utiliza un código de verificación para establecer una nueva contraseña.

Este sistema es un desarrollo académico orientado a demostración y pruebas; no debe asumirse que cuenta con todas las medidas necesarias para un despliegue público en producción.

## 9. Pruebas unitarias y calidad de código

Se integraron pruebas automatizadas del frontend con **Jasmine y Karma**, ejecutadas mediante **ChromeHeadless**. La cobertura se genera con `karma-coverage` y se analiza con SonarQube.

**Resultados obtenidos durante la validación final:**

- **173 pruebas unitarias exitosas.**
- **Cobertura superior al 80 % exigido**, aproximadamente 86 % en los reportes obtenidos.
- **SonarQube: Quality Gate Passed.**

Para ejecutar las pruebas desde `foro-frontend/`:

```powershell
npm install
npm test
```

Para una ejecución automatizada sin modo interactivo se puede utilizar la opción `--watch=false` si está admitida por la configuración del proyecto. El archivo `karma.conf.cjs` define ChromeHeadless y genera los resultados en `coverage/foro-frontend/`, incluidos el reporte HTML y `lcov.info`.

Las pruebas funcionales también incluyeron validaciones en Postman, autorización, navegación, operaciones CRUD y verificación de persistencia en Oracle mediante DBeaver.

## 10. Control de versiones

El proyecto se desarrolla y versiona mediante Git y GitHub. El repositorio incluye el frontend, los tres microservicios, el arquetipo y los scripts de la base de datos.

**Repositorio:** https://github.com/JosMesiasF/dsy2205-foro-backend

## 11. Entrega académica

La entrega final de la Semana 8 contempla:

1. Código fuente de Angular, microservicios Spring Boot, arquetipo y scripts de Oracle en un archivo `.zip` o `.rar`.
2. Enlace al repositorio Git en el AVA.
3. Enlace o grabación de presentación con Kaltura, de máximo 10 minutos.
4. Demostración del funcionamiento y comunicación de frontend/backend, pruebas unitarias y cobertura de SonarQube.

No incluir en el comprimido carpetas generadas como `node_modules/`, `target/`, `dist/`, `.angular/`, `.scannerwork/`, ni archivos locales de credenciales. Conservar los archivos de configuración y scripts necesarios para reconstruir el proyecto.

---

*Proyecto académico: Desarrollo Full Stack III (DSY2205), Duoc UC.*
