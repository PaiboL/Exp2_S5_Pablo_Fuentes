# Foro Nexo con Tienda del Campus · Evaluación Final Transversal

Desarrollo Full Stack III · DSY2205 · Semana 9 · Forma B · Pablo Fuentes

[GitHub · rama de la EFT](https://github.com/PaiboL/Exp2_S5_Pablo_Fuentes/tree/entrega-dsy2205-eft-s9)

La Forma B describe una tienda en línea y mantiene las operaciones del foro. Esta versión continúa la aplicación de la semana 8 e integra una tienda de seis artículos con pedidos y retiro en el campus. La aclaración docente de la semana 9 permite ejecutar Docker y Oracle en local.

## Inicio rápido en Windows

1. Extrae el ZIP en una ruta corta, por ejemplo `C:\EFT`. Inicia Docker Desktop con contenedores Linux e instala Python 3.10 o posterior. Libera los puertos 1521, 8025 y 8080 a 8083.
2. Ejecuta `Validar_EFT.cmd` o abre PowerShell en la carpeta de `compose.yaml` y ejecuta `python scripts/preparar_entrega.py`. La primera construcción puede tardar varios minutos. El proceso instala los esquemas en un volumen propio, prueba la aplicación y conserva un pedido simulado de laboratorio. Las claves locales se generan en el primer inicio.
3. Solo si la prueba termina correctamente, busca el ZIP de la ejecución en `para_ava/<fecha-hora>/`. Incluye el JSON nuevo de Oracle. El ZIP de origen queda intacto. Los contenedores siguen disponibles para grabar.
4. Abre [Foro Nexo](http://localhost:8080) y el [buzón de laboratorio](http://localhost:8025). Tras iniciar sesión, el menú permite entrar a Tienda. En la cuenta administradora también aparecen Inventario y Administración.

| Cuenta local | Función |
|---|---|
| miembro@foro.local | Comprar, consultar pedidos propios y participar en conversaciones |
| moderador@foro.local | Editar contenido de otros autores |
| admin@foro.local | Administrar productos, pedidos, usuarios, categorías y bloqueos |

Las tres cuentas de demostración usan `ForoDemo2026!`. Solo están previstas para el laboratorio local. El pago es una simulación sin datos bancarios.

## Evidencia de esta versión

| Comprobación | Resultado | Archivo |
|---|---|---|
| Angular y Jasmine | 118 aprobadas | [Ejecución XML](evidencias/sonar-test-execution.xml) |
| SonarQube local | 99,8 % global y Quality Gate OK | [Panel](evidencias/sonarqube/dashboard.png) · [Medidas](evidencias/sonarqube/resultado.json) |
| Karma | 418 líneas instrumentadas cubiertas | [Informe HTML](evidencias/cobertura/index.html) |
| Java | 19 en usuarios, 29 en foro y comercio, 7 en administración | [Registro Maven](evidencias/01_backend.log) |
| HTTP y Chromium con H2 | 136 aserciones de Newman, 8 comprobaciones de integración y 24 de navegador | [API](evidencias/09_integracion_http.json) · [Interfaz](evidencias/10_navegador.json) |
| Docker Compose | Se verificaron ambos archivos de configuración y cuatro rutas de construcción | [Alcance](evidencias/03_compose.json) |

El entorno de preparación permitió probar H2 y validar Compose. La ejecución de contenedores y Oracle se acredita por separado con el JSON de `evidencias/oracle` cuando se ejecuta la verificación en Docker Desktop. Las evidencias de `antecedentes` corresponden únicamente a las semanas anteriores.

## Documentación

- [Ejecución, arquetipo y pruebas](documentacion/01_Ejecucion.md)
- [Arquitectura y trazabilidad de los diez criterios](documentacion/02_Arquitectura_y_pauta.md)
- [Informe de la EFT](documentacion/Informe_EFT_S9_Pablo_Fuentes.docx)
- [Guion de Kaltura](documentacion/Guion_Kaltura_EFT_S9_Pablo_Fuentes.docx)
- [Texto para adjuntar los enlaces](documentacion/03_AVA.txt)

Para descargar la rama exacta, usa `git clone --branch entrega-dsy2205-eft-s9 https://github.com/PaiboL/Exp2_S5_Pablo_Fuentes.git NexoEFT`. El nombre del repositorio conserva la semana de origen. En el ZIP, `git clone historial-desarrollo.bundle ../HistorialNexo` permite inspeccionar también los commits locales. Consulta las ramas con `git -C ../HistorialNexo log --graph --oneline --all`.
