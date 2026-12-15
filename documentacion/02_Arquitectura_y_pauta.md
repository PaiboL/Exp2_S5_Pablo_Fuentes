# Arquitectura y relación con la pauta

## Cómo se resuelve la Forma B

La tienda y el foro comparten sesión y navegación. El miembro de la comunidad compra material de estudio y publica consultas. El administrador prepara pedidos, actualiza fichas y modera contenido. Se conservan los nombres técnicos de los servicios de S8 para mantener los contratos existentes.

| Componente | API o función | Persistencia |
|---|---|---|
| Angular y Nginx, 8080 | La ruta /api dirige cada solicitud. El cliente recibe JSON y estados HTTP. | Sesión en sessionStorage, carrito temporal en memoria |
| usuarios-service, 8081 | /api/auth, /api/usuarios y /api/roles para acceso, recuperación, perfil y administración | USUARIOS_APP |
| foro-service, 8082 | /api/productos, /api/pedidos, /api/categorias, /api/temas y /api/comentarios | FORO_APP, con las tablas de la comunidad y de comercio |
| moderacion-service, 8083 | /api/gestion/productos, /api/gestion/pedidos y /api/moderaciones | MODERACION_APP para decisiones, API del servicio comercial para inventario |
| Mailpit, 8025 | Correo de recuperación simulado en laboratorio | Buzón local |
| Oracle Free, 1521 | FREEPDB1 y tres esquemas | Volumen de Compose |

## Decisiones de implementación

- ForoFacade coordina las búsquedas. TiendaFacade mantiene cantidades, pedidos y avisos en el ámbito de la página. El carrito se descarta al salir de esa página. Una compra confirmada queda en el historial. Los guards restringen vistas y Spring vuelve a autorizar las solicitudes.
- El controlador ProductosAdminController exige ADMIN y valida versiones y datos. Solicita la actualización a través de HTTP al servicio comercial, que vuelve a comprobar el rol. Nginx bloquea /api/inventario hacia el cliente. Mantener los productos y los pedidos en un mismo esquema permite descontar existencias y registrar el pedido en la misma transacción.
- En POST /api/pedidos la identidad proviene del token. El servidor comprueba la cantidad y el precio vigente, conserva precio y nombre al momento de compra y calcula el total en pesos chilenos. Bloquea las filas por ID ascendente y revierte la operación si falla un artículo. La pareja cliente y referencia evita duplicar compras al reintentar. Un cambio de precio o una edición con una versión antigua devuelve 409.
- El retiro de un producto lo oculta de la tienda y preserva el detalle de pedidos anteriores. El pago simulado se confirma sin tarjetas ni servicios externos. Los estados válidos siguen el orden PAGADO_SIMULADO, LISTO y ENTREGADO. Un cliente solo puede consultar sus pedidos.
- El arquetipo propio contiene el arranque, configuración de seguridad, pruebas y el patrón Builder para ApiError. ErrorHandler genera el cuerpo JSON y selecciona el estado HTTP. Los registros de creación, instalación y generación de los tres servicios están en antecedentes/semana5/evidencias, archivos 01 a 03.
- El JWT tiene vigencia limitada. Los cambios de rol se reflejan al renovar la sesión. Se usan datos de laboratorio, contraseñas cifradas mediante hash BCrypt y códigos de recuperación temporales de un solo uso. La demostración no requiere datos personales reales.

## Evidencia por criterio

| Nº | Puntos | Dónde revisar |
|---|---:|---|
| 1 | 5 | Rama entrega-dsy2205-eft-s9 y rama local feature/tienda-eft, frontend/src/app/tienda.facade.ts y arquetipo/foro-archetype |
| 2 | 5 | evidencias/tienda-375.png, tienda-768.png y tienda-1280.png, más las vistas de foro. Grilla Bootstrap de 12 columnas |
| 3 | 10 | auth.page, profile.page, editor.page, topic.page, admin.page y tienda.page. Pruebas de formularios y de navegación |
| 4 | 8 | frontend/src/styles.css, tienda.page.css, public/logo.svg y seis ilustraciones de producto en public/tienda |
| 5 | 18 | Roles de cliente y administrador, permisos de moderador, búsqueda, carrito, pago, historial, entrega, administración y foro. Evidencias 09 y 10 |
| 6 | 10 | evidencias/sonarqube/resultado.json, dashboard.png, cobertura.png y evidencias/cobertura/index.html |
| 7 | 18 | microservicios, scripts/flujo_tienda.py, registros de generación de Maven, colecciones Postman y pruebas de integración |
| 8 | 10 | database, perfiles Oracle y scripts/verificar_oracle.py. Mostrar SQL y el JSON local tras completar la prueba |
| 9 | 10 | Dockerfile.backend, frontend/Dockerfile, frontend/nginx.conf y compose.yaml. Mostrar contenedores y las peticiones en vivo |
| 10 | 6 | Grabación individual de Kaltura de 10 a 15 min. Usar el guion de demostración y adjuntar el enlace en AVA |

Las filas 8 a 10 aplican la aclaración docente de la semana 9 sobre ejecución local. El resultado del análisis corresponde al frontend. El backend se comprueba mediante pruebas unitarias y de integración funcionales, conforme al anuncio.
