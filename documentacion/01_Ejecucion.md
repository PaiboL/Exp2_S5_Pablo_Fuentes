# Guía de ejecución y verificación de Foro Nexo

Ejecuta cada bloque desde la carpeta extraída que contiene `compose.yaml`, salvo cuando se indique otra carpeta. Usa ventanas distintas para la aplicación y el análisis de calidad.

## 1. Aplicación con Docker Desktop y Oracle

Usa Docker Desktop con contenedores Linux y Compose v2 con soporte para `--wait`. Instala Python 3.10 o posterior. Reserva los puertos locales 1521, 8025 y 8080 a 8083. Deja memoria para Oracle y tres procesos Java. El primer inicio descarga las imágenes y puede tardar varios minutos.

Para aislar el volumen de esta actividad de uno anterior, usa el mismo nombre de proyecto en todas las ventanas de PowerShell en que ejecutes Compose. Si ya hay una instancia anterior en esos puertos, detenla primero desde su carpeta.

```powershell
$env:COMPOSE_PROJECT_NAME = 'nexo-eft-s9'
python scripts/preparar_entrega.py
docker compose ps
docker compose exec -T oracle sqlplus -s / as sysdba "@/schema/demo_s9.sql"
```

En Windows puedes sustituir `python` por `py -3`. El verificador genera claves aleatorias en `.env` solo si el archivo no existe. Consérvalo mientras utilices ese volumen. El directorio `database/init` se ejecuta en la primera inicialización de Oracle y carga los tres esquemas de FREEPDB1. Evita compartir las claves o incluirlas en el ZIP.

El verificador espera a que los servicios estén disponibles. Comprueba los permisos para modificar el inventario, crea una ficha temporal, registra un pedido de dos unidades a $1.250, prueba la reversión de una compra incompleta y verifica que reintentar un pago con la misma referencia no descuente existencias otra vez. El pedido de $2.500 queda en el historial del miembro y el producto queda retirado. Cada ejecución genera un pedido nuevo de prueba. Consulta las categorías, prueba permisos, crea y edita un tema, registra un comentario, lo bloquea y lo restaura. Contrasta registros en Oracle, reinicia solo el servicio de foro, vuelve a leer el título y elimina el tema y el comentario de prueba. Revisa la fecha y el campo `completo` del archivo más reciente de `evidencias/oracle`. En caso de fallo, revisa las últimas líneas del servicio afectado antes de repetir.

```powershell
docker compose logs --tail=80 oracle usuarios foro moderacion frontend
```

Si la comprobación es satisfactoria se guarda una copia nueva del ZIP en para_ava, en la subcarpeta correspondiente a la hora de la prueba. Se incluyen las rutas enumeradas en archivos_entrega.txt y el JSON recién creado. Nunca adjuntes la carpeta completa de trabajo al AVA porque contiene las claves locales.

Abre http://localhost:8080 y http://localhost:8025. Registra una cuenta de laboratorio, cambia el perfil, abre una conversación y responde. En otra ventana privada entra con la cuenta administradora. Bloquea el comentario y comprueba el cambio desde la primera cuenta. Repite la consulta SQL anterior antes y después de restaurarlo. Compara el ID del comentario con el recurso de la decisión. Finalizada la demostración, usa `docker compose stop` para conservar los datos y `docker compose start` para volver a iniciar.

## 2. Angular y SonarQube en el equipo local

Requisitos de referencia para las pruebas: Node 22.14, npm, Google Chrome y SonarQube Community instalado de forma nativa. La medición incluida se obtuvo con SonarQube 24.12.0.100206. Inicia el servidor local con el Java compatible con tu distribución. En Windows, el archivo de arranque está en `bin/windows-x86-64/StartSonar.bat` de la distribución ZIP.

1. Abre http://localhost:9000. Crea, si corresponde, el proyecto local con clave `foro-nexo-pablo-fuentes-eft-s9`.
2. Genera un token de usuario en tu cuenta de SonarQube. Necesita ejecutar análisis y consultar las medidas del proyecto. No lo muestres en la grabación.
3. Ejecuta lo siguiente en PowerShell. Si tu servidor usa otra dirección, ajusta también la propiedad `sonar.host.url` de `frontend/sonar-project.properties`.

```powershell
cd frontend
npm ci
npm run build
$env:SONAR_HOST_URL = 'http://localhost:9000'
$env:SONAR_TOKEN = [Net.NetworkCredential]::new('', (Read-Host 'Token local' -AsSecureString)).Password
npm run verify:sonar
Remove-Item Env:SONAR_TOKEN
cd ..
```

El comando ejecuta Karma, genera LCOV y XML, lanza el análisis y espera a que SonarQube lo procese. Comprueba que se importaron todas las pruebas sin fallos ni omisiones y que la cobertura global alcanza el 80 %. También registra el estado del Quality Gate. Consulta **Overall Code** en http://localhost:9000/dashboard?id=foro-nexo-pablo-fuentes-eft-s9 y revisa la fecha del último análisis. La primera descarga puede tomar tiempo. La EFT separa el análisis de Angular de la ejecución de la aplicación en contenedores. Haz un ensayo antes de grabar.

Para repetir solo las pruebas, ejecuta `npm run test:coverage` dentro de `frontend`. Si Chrome no se detecta, configura `CHROME_BIN` con la ruta local al ejecutable. Los resultados nuevos quedan en `frontend/coverage/foro`, `frontend/reports` y, tras el análisis, en `evidencias/sonarqube/resultado.json`. Las imágenes incluidas corresponden a la ejecución de preparación del ZIP.

## 3. Pruebas Java y recorrido independiente con H2

Para repetir la integración de laboratorio, detén los contenedores que usen los mismos puertos. Se requiere Java 17, Maven 3.9, Node, Python con pip y el puerto 1025 libre. Usa una copia aparte si deseas conservar los registros originales.

```powershell
mvn -f microservicios/pom.xml clean verify
cd frontend
npm ci
npm run build
cd ../qa
npm ci
npx playwright install chromium
cd ..
python -m pip install -r qa/requirements.txt
$env:PYTHONUTF8 = "1"
python scripts/verificar_demo.py
```

El script inicia los tres servicios con H2 y un buzón temporal, ejecuta Newman y Chromium y cierra los procesos al finalizar. Los resultados prueban las rutas HTTP y la interfaz. La comprobación del motor Oracle requiere el paso 1.

## 4. Reutilización del arquetipo

Instala la plantilla propia y genera un ejemplo fuera del código de la entrega, en una carpeta donde aún no exista `ms-demo`.

```powershell
mvn -f arquetipo/foro-archetype/pom.xml clean install
cd ..
mvn org.apache.maven.plugins:maven-archetype-plugin:3.4.1:generate "-DarchetypeGroupId=cl.duoc.foro" "-DarchetypeArtifactId=foro-archetype" "-DarchetypeVersion=1.0.0" "-DgroupId=cl.duoc.demo" "-DartifactId=ms-demo" "-Dversion=1.0.0" "-Dpackage=cl.duoc.demo" "-DinteractiveMode=false" "-DarchetypeCatalog=local"
mvn -f ms-demo/pom.xml test
```

Compara el paquete generado, la clase ApiError y ErrorHandler con los de usuarios, foro y moderación. Los registros originales de creación y uso están en `antecedentes/semana5/evidencias`.

## 5. Entrega individual

Graba en Kaltura un video de entre 10 y 15 minutos. Muestra el proceso de compra y la preparación del pedido con ambos roles, además del foro. Revisa el audio y el acceso al video. Usa el texto de `03_AVA.txt` después de reemplazar el marcador del video. Adjunta el ZIP y comprueba ambos enlaces antes del único envío del AVA.
