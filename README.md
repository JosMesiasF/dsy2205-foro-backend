# NEXO — Sistema de Foros en Línea

## Desarrollo Full Stack III (DSY2205) — Evaluación Final Transversal, Semana 9

**NEXO** es una aplicación web Full Stack para gestionar un foro temático. Integra un frontend Angular, tres microservicios REST con Spring Boot y una base de datos Oracle. Este repositorio corresponde al mismo proyecto desarrollado durante las experiencias anteriores de la asignatura.

> **Alcance de la entrega:** el proyecto se desarrolló y demostró en un entorno local con Docker Desktop, conforme a la indicación del docente. Las direcciones `localhost` no representan un despliegue público.

## 1. Funcionalidades

- Registro de usuarios, inicio y cierre de sesión; roles `USER` y `ADMIN`.
- Recuperación de contraseña mediante un código temporal en modo de demostración local.
- Perfil de usuario y actualización de datos.
- Consulta de cinco categorías: Tecnología, Videojuegos, Educación, Entretenimiento y General.
- Búsqueda, creación, edición y eliminación de publicaciones.
- Creación, edición y eliminación de comentarios.
- Moderación administrativa de publicaciones y comentarios.
- Validación de formularios, interfaz responsive y consumo de APIs REST en formato JSON.

## 2. Tecnologías

| Capa | Tecnologías |
|---|---|
| Frontend | Angular 22, TypeScript, HTML, CSS, Bootstrap 5 |
| Backend | Java 21, Spring Boot 4.1.2, Spring Web MVC, Spring Data JPA, Maven |
| Datos | Oracle Database, servicio `FREEPDB1`, esquema `FORO_APP` |
| Pruebas frontend | Jasmine, Karma, ChromeHeadless, cobertura LCOV |
| Pruebas backend | JUnit, Mockito, JaCoCo |
| Calidad | SonarQube local |
| Entorno y control de versiones | Docker Desktop, DBeaver, Postman, Git y GitHub |

## 3. Arquitectura y estructura del repositorio

```text
arquetipo-springboot/                  Arquetipo Maven del backend
database/                             Scripts Oracle
foro-frontend/                        Frontend Angular
foro-service/                         Categorías, temas y comentarios
moderacion-service/                   Moderación administrativa
usuarios-service/usuarios-service/    Usuarios, sesión y recuperación
README.md
```

El frontend consume APIs REST; los microservicios separan responsabilidades en controladores, servicios, modelos/repositorios y DTO, e implementan validaciones y permisos en la capa de negocio.

| Componente | Puerto interno habitual | Puerto publicado en el entorno local usado para la demostración |
|---|---:|---:|
| Angular | 4200 (con `ng serve`) | **8091** (contenedor `foro-angular-nexo-prueba`) |
| Usuarios | 8081 | **18086** (`foro-usuarios-nexo-v2`) |
| Foro | 8083 | **8086** (`foro-api-semana5`) |
| Moderación | 8084 | **8087** (`foro-moderacion-semana8`) |
| Oracle | 1521 | 1521 |

Los mapeos Docker dependen de la configuración de cada equipo: comprobarlos con `docker ps` antes de probar el sistema.

## 4. Base de datos Oracle

Los scripts de `database/` incluyen:

1. `DSY2205_01_estructura_bd.sql`: estructura inicial de las tablas `USUARIOS`, `CATEGORIAS`, `TEMAS` y `COMENTARIOS` y cinco categorías.
2. `DSY2205_02_datos_prueba.sql`: tres usuarios de demostración, tres temas y tres comentarios. Incluye los correos de prueba y sus contraseñas académicas.

Para una base **nueva**, preparar `FREEPDB1`, crear el esquema `FORO_APP` con los permisos necesarios, conectarse como ese usuario (por ejemplo, desde DBeaver) y ejecutar los scripts en el orden indicado. No ejecutar de nuevo el script de estructura si ya existen las tablas.

Los microservicios Usuarios y Foro requieren la variable `FORO_DB_PASSWORD` con la contraseña local de Oracle. La aplicación no debe guardar credenciales reales en Git.

La recuperación de contraseña de demostración **no requiere una tabla adicional**: los códigos se mantienen temporalmente en memoria en `RecuperacionPasswordService`, con vigencia de 10 minutos, un intervalo mínimo entre solicitudes y límite de intentos. Para esa función el servicio debe estar configurado en modo demo con `APP_RECUPERACION_DEMO=true`. El código se registra en el log local y no se envía por correo; esta modalidad no está diseñada para producción.

## 5. Ejecución local

### Opción A: contenedores ya creados en el equipo de demostración

```powershell
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```

Verificar Oracle, Usuarios, Foro, Moderación y Angular. Acceso al frontend actualizado: **http://localhost:8091**. Para un entorno recién instalado se deben crear/configurar los contenedores y el esquema Oracle; no basta con ejecutar `docker start` si los contenedores no existen.

### Opción B: servicios Java en Windows (sin contenedores de aplicación)

Con Oracle `FREEPDB1` accesible en `localhost:1521`, definir en cada terminal que lo requiera la variable `FORO_DB_PASSWORD` **sin escribir la clave en archivos del repositorio**:

```powershell
$segura = Read-Host 'Clave de FORO_APP' -AsSecureString
$env:FORO_DB_PASSWORD = [System.Net.NetworkCredential]::new('', $segura).Password
```

Ejecutar en terminales separadas desde la raíz del repositorio:

**Usuarios:**

```powershell
cd usuarios-service/usuarios-service
.\mvnw.cmd spring-boot:run
```

**Foro:**

```powershell
cd foro-service
.\mvnw.cmd spring-boot:run
```

**Moderación** (si Usuarios y Foro usan sus puertos internos habituales en Windows):

```powershell
cd moderacion-service
$env:USUARIOS_SERVICE_URL = 'http://localhost:8081'
$env:FORO_SERVICE_URL = 'http://localhost:8083'
.\mvnw.cmd spring-boot:run
```

**Angular:**

```powershell
cd foro-frontend
npm install
npm start
```

El frontend ejecutado con Angular CLI suele abrir en `http://localhost:4200`. Sus URLs de consumo de APIs deben corresponder al entorno elegido; los puertos Docker de arriba no se aplican automáticamente a `ng serve`.

## 6. Endpoints REST principales

### Usuarios (`usuarios-service`)

- `GET /api/usuarios`, `GET /api/usuarios/{id}`
- `POST /api/usuarios`, `PUT /api/usuarios/{id}`, `DELETE /api/usuarios/{id}`
- `POST /api/usuarios/login`
- `POST /api/usuarios/recuperacion/solicitar`
- `POST /api/usuarios/recuperacion/restablecer`

### Foro (`foro-service`)

- `GET /api/categorias`, `GET /api/categorias/{id}`
- `GET /api/temas`, `GET /api/temas/{id}`, filtros `?buscar=` y `?categoriaId=`
- `POST /api/temas`, `PUT /api/temas/{id}`, `DELETE /api/temas/{id}`
- `GET /api/comentarios`, `GET /api/comentarios/{id}`, filtro `?temaId=`
- `POST /api/comentarios`, `PUT /api/comentarios/{id}`, `DELETE /api/comentarios/{id}`

Las operaciones administrativas se implementan en `moderacion-service`. Consultar sus controladores para rutas y permisos exactos.

## 7. Pruebas automatizadas: cómo reproducirlas

**Requisitos:** JDK 21 para Java; Node.js/npm y un navegador Chromium compatible para Karma. Las pruebas unitarias Java incorporadas utilizan dobles de prueba y se ejecutaron correctamente desde una copia limpia de GitHub **sin requerir Oracle**. Esto no equivale a demostrar que la aplicación completa funcione sin configurarla.

### Angular

```powershell
cd foro-frontend
npm install
npm.cmd test -- --watch=false --browsers=ChromeHeadless --coverage
Start-Process '.\coverage\foro-frontend\index.html'
```

Si Chrome no está en la ruta predeterminada, configurar `CHROME_BIN` con la ruta del ejecutable de Chrome o Brave antes de ejecutar Karma.

### Backend (cada comando desde la carpeta indicada)

**Usuarios:**

```powershell
cd usuarios-service/usuarios-service
.\mvnw.cmd clean verify
Start-Process '.\target\site\jacoco\index.html'
```

**Foro:**

```powershell
cd foro-service
.\mvnw.cmd clean verify
Start-Process '.\target\site\jacoco\index.html'
```

**Moderación:**

```powershell
cd moderacion-service
.\mvnw.cmd clean verify
Start-Process '.\target\site\jacoco\index.html'
```

Los tres comandos se verificaron con éxito desde una nueva copia del repositorio. La prueba de arranque `contextLoads` de Usuarios y Foro se retiró porque necesitaba una configuración real de Oracle; sus pruebas unitarias de negocio se mantienen. Moderación sí conserva y ejecuta su prueba de contexto.

### Resultados de la evaluación

| Componente | Cobertura SonarQube | Estado |
|---|---:|---|
| Angular | **86,9 %** | Quality Gate Passed |
| Usuarios | **90,7 %** | Quality Gate Passed |
| Foro | **91,2 %** | Quality Gate Passed |
| Moderación | **97,7 %** | Quality Gate Passed |

En Angular se verificaron **173 pruebas exitosas**. En Foro se verificaron **106 pruebas exitosas**, y en Moderación **21**. Los valores son resultados del entorno de evaluación, no porcentajes fijados por configuración: pueden variar si se modifica el código o se cambia la versión del analizador.

**Nota sobre SonarQube:** los reportes de JaCoCo se generan en `target/site/jacoco/jacoco.xml`, mientras que Angular genera `coverage/foro-frontend/lcov.info`. Los proyectos SonarQube se crearon en una instancia **local** y sus URL no son públicas. Para repetir el análisis, el evaluador debe disponer de SonarQube y autorización de análisis en su propia instancia.

Por ejemplo, para analizar **Foro** tras `clean verify` y con `SONAR_TOKEN` configurado de forma segura:

```powershell
.\mvnw.cmd org.sonarsource.scanner.maven:sonar-maven-plugin:5.8.0.7211:sonar `
  '-Dsonar.projectKey=nexo-backend-foro' `
  '-Dsonar.host.url=http://localhost:9002' `
  '-Dsonar.coverage.jacoco.xmlReportPaths=target/site/jacoco/jacoco.xml'
```

Para Usuarios y Moderación usar las claves `nexo-backend-usuarios` y `nexo-backend-moderacion`, respectivamente, desde sus carpetas. No publicar los tokens en el repositorio.

## 8. Diseño y seguridad

- Patrón de separación en capas: **controller → service → repository/model**, con DTO para los datos recibidos y enviados.
- Componente Angular organizado en vistas, servicios y rutas.
- Verificación de identidad y roles `USER` / `ADMIN` para limitar las acciones sobre contenidos.
- Hash de contraseñas PBKDF2 con salt.
- Validaciones de campos y contraseña. La recuperación exige al menos una minúscula, una mayúscula, un número, un carácter especial y una longitud de 8 a 20 caracteres.
- Diseño visual con Bootstrap y distribución responsive para diferentes tamaños de pantalla.

El sistema es académico y la modalidad de recuperación en logs está restringida al uso local de demostración. No se presenta como configuración segura para producción.

## 9. Control de versiones y entrega EFT

Repositorio: https://github.com/JosMesiasF/dsy2205-foro-backend

La entrega de Semana 9 incluye:

1. ZIP del código fuente Angular, tres microservicios, arquetipo Maven, scripts Oracle y esta documentación.
2. Enlace de GitHub en AVA.
3. Video grabado con Kaltura de **10 a 15 minutos**, mostrando proyecto, funcionamiento, integración, patrón/arquetipo y cobertura.

La demostración de NEXO y de Oracle/Docker se hace de forma local conforme a la indicación del profesor, aunque el enunciado genérico de la pauta mencione Cloud. No se ha sustituido el proyecto original por el ejemplo de tienda indicado en otro apartado de las instrucciones.

Para generar un ZIP reproducible con el contenido *versionado*, ejecutar desde la raíz tras confirmar el commit de entrega:

```powershell
git archive --format=zip --output=..\NEXO_DSY2205_EFT_S9.zip HEAD
```

`git archive` no agrega archivos temporales no versionados como `target/`, `node_modules/`, `.sonar/` ni credenciales locales. Verificar los archivos del ZIP antes de entregarlo. No publicar tokens, contraseñas reales ni datos personales en código o evidencia.

---

Proyecto académico: Desarrollo Full Stack III (DSY2205) — Duoc UC.
