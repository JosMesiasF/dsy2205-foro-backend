 .gitignore                                         |   10 [32m+[m
 arquetipo-springboot/pom.xml                       |   31 [32m+[m
 .../META-INF/maven/archetype-metadata.xml          |   41 [32m+[m
 .../resources/archetype-resources/.dockerignore    |    6 [32m+[m
 .../resources/archetype-resources/.gitattributes   |    2 [32m+[m
 .../.mvn/wrapper/maven-wrapper.properties          |    6 [32m+[m
 .../main/resources/archetype-resources/Dockerfile  |   19 [32m+[m
 .../src/main/resources/archetype-resources/mvnw    |  295 [32m+[m
 .../main/resources/archetype-resources/mvnw.cmd    |  189 [32m+[m
 .../src/main/resources/archetype-resources/pom.xml |   59 [32m+[m
 .../src/main/java/UsuariosServiceApplication.java  |   16 [32m+[m
 .../main/java/controller/UsuarioController.java    |  100 [32m+[m
 .../main/java/dto/ActualizarUsuarioRequest.java    |   10 [32m+[m
 .../src/main/java/dto/LoginRequest.java            |   10 [32m+[m
 .../src/main/java/dto/RegistroUsuarioRequest.java  |   10 [32m+[m
 .../src/main/java/dto/UsuarioResponse.java         |   23 [32m+[m
 .../usuarios/controller/UsuarioController.java     |  100 [32m+[m
 .../usuarios/dto/ActualizarUsuarioRequest.java     |   10 [32m+[m
 .../main/java/foro/usuarios/dto/LoginRequest.java  |   10 [32m+[m
 .../foro/usuarios/dto/RegistroUsuarioRequest.java  |   10 [32m+[m
 .../java/foro/usuarios/dto/UsuarioResponse.java    |   23 [32m+[m
 .../src/main/java/foro/usuarios/model/Usuario.java |   72 [32m+[m
 .../usuarios/repository/UsuarioRepository.java     |   16 [32m+[m
 .../foro/usuarios/security/AutorizacionFiltro.java |  143 [32m+[m
 .../java/foro/usuarios/service/UsuarioService.java |  198 [32m+[m
 .../main/java/foro/usuarios/util/PasswordUtil.java |   97 [32m+[m
 .../src/main/java/model/Usuario.java               |   72 [32m+[m
 .../main/java/repository/UsuarioRepository.java    |   16 [32m+[m
 .../src/main/java/security/AutorizacionFiltro.java |  143 [32m+[m
 .../src/main/java/service/UsuarioService.java      |  198 [32m+[m
 .../src/main/java/util/PasswordUtil.java           |   97 [32m+[m
 .../src/main/resources/application.properties      |   17 [32m+[m
 .../test/java/UsuariosServiceApplicationTests.java |   16 [32m+[m
 .../usuarios/UsuariosServiceApplicationTests.java  |   16 [32m+[m
 .../resources/projects/basic/archetype.properties  |    5 [32m+[m
 .../src/test/resources/projects/basic/goal.txt     |    0
 foro-frontend/.dockerignore                        |    7 [32m+[m
 foro-frontend/.editorconfig                        |   17 [32m+[m
 foro-frontend/.gitignore                           |   44 [32m+[m
 foro-frontend/.prettierrc                          |   12 [32m+[m
 foro-frontend/Dockerfile                           |   20 [32m+[m
 foro-frontend/README.md                            |   59 [32m+[m
 foro-frontend/angular.json                         |   73 [32m+[m
 foro-frontend/nginx.conf                           |   12 [32m+[m
 foro-frontend/package-lock.json                    | 7106 [32m++++++++++++++++++++[m
 foro-frontend/package.json                         |   34 [32m+[m
 foro-frontend/public/favicon.ico                   |  Bin [31m0[m -> [32m15086[m bytes
 foro-frontend/src/app/app.config.ts                |   10 [32m+[m
 foro-frontend/src/app/app.css                      |  164 [32m+[m
 foro-frontend/src/app/app.html                     |  107 [32m+[m
 foro-frontend/src/app/app.routes.ts                |   37 [32m+[m
 foro-frontend/src/app/app.spec.ts                  |   24 [32m+[m
 foro-frontend/src/app/app.ts                       |   18 [32m+[m
 foro-frontend/src/app/pages/admin/admin.css        |    0
 foro-frontend/src/app/pages/admin/admin.html       |  119 [32m+[m
 foro-frontend/src/app/pages/admin/admin.ts         |   37 [32m+[m
 .../src/app/pages/crear-tema/crear-tema.css        |    0
 .../src/app/pages/crear-tema/crear-tema.html       |   53 [32m+[m
 .../src/app/pages/crear-tema/crear-tema.ts         |   50 [32m+[m
 foro-frontend/src/app/pages/inicio/inicio.css      |  214 [32m+[m
 foro-frontend/src/app/pages/inicio/inicio.html     |  107 [32m+[m
 foro-frontend/src/app/pages/inicio/inicio.ts       |   51 [32m+[m
 foro-frontend/src/app/pages/login/login.css        |    0
 foro-frontend/src/app/pages/login/login.html       |   60 [32m+[m
 foro-frontend/src/app/pages/login/login.ts         |   32 [32m+[m
 foro-frontend/src/app/pages/perfil/perfil.css      |    0
 foro-frontend/src/app/pages/perfil/perfil.html     |   47 [32m+[m
 foro-frontend/src/app/pages/perfil/perfil.ts       |   36 [32m+[m
 .../recuperar-password/recuperar-password.css      |    0
 .../recuperar-password/recuperar-password.html     |   73 [32m+[m
 .../pages/recuperar-password/recuperar-password.ts |   67 [32m+[m
 foro-frontend/src/app/pages/registro/registro.css  |    0
 foro-frontend/src/app/pages/registro/registro.html |   79 [32m+[m
 foro-frontend/src/app/pages/registro/registro.ts   |   48 [32m+[m
 .../src/app/pages/tema-detalle/tema-detalle.css    |    0
 .../src/app/pages/tema-detalle/tema-detalle.html   |  241 [32m+[m
 .../src/app/pages/tema-detalle/tema-detalle.ts     |  126 [32m+[m
 foro-frontend/src/app/pages/temas/temas.css        |    0
 foro-frontend/src/app/pages/temas/temas.html       |   74 [32m+[m
 foro-frontend/src/app/pages/temas/temas.ts         |   35 [32m+[m
 foro-frontend/src/app/services/auth.ts             |  141 [32m+[m
 foro-frontend/src/app/services/foro.ts             |  239 [32m+[m
 foro-frontend/src/index.html                       |   13 [32m+[m
 foro-frontend/src/main.ts                          |    6 [32m+[m
 foro-frontend/src/styles.css                       |   87 [32m+[m
 foro-frontend/tsconfig.app.json                    |   14 [32m+[m
 foro-frontend/tsconfig.json                        |   31 [32m+[m
 foro-frontend/tsconfig.spec.json                   |   14 [32m+[m
 foro-service/.dockerignore                         |    6 [32m+[m
 foro-service/Dockerfile                            |   19 [32m+[m
 .../service/UsuarioAutenticacionService.java       |    2 [32m+[m[31m-[m
 usuarios-service/usuarios-service/.dockerignore    |    6 [32m+[m
 usuarios-service/usuarios-service/Dockerfile       |   19 [32m+[m
 93 files changed, 11975 insertions(+), 1 deletion(-)
