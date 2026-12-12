# Foro Nexo · Experiencia 3, semana 8

Pablo Fuentes · DSY2205 · Desarrollo Full Stack III · Caso B

[Rama de la entrega en GitHub](https://github.com/PaiboL/Exp2_S5_Pablo_Fuentes/tree/entrega-dsy2205-s8)

Esta entrega continúa el foro de la sumativa 2. El nombre del repositorio conserva la semana de origen. Para obtener el código de S8 usa la rama indicada.

```powershell
git clone --branch entrega-dsy2205-s8 https://github.com/PaiboL/Exp2_S5_Pablo_Fuentes.git ForoNexoS8
```

## Ejecución local

Desde la carpeta que contiene `compose.yaml`, inicia Docker Desktop en modo Linux y ejecuta con Python 3.10 o posterior en un entorno de laboratorio. Si reutilizas el volumen de S5, conserva su archivo de configuración local con las mismas claves. Para un entorno independiente con volumen nuevo usa `$env:COMPOSE_PROJECT_NAME = 'foro-nexo-s8'` en la misma ventana de PowerShell y libera antes los puertos.

```powershell
python scripts/verificar_oracle.py
docker compose ps
```

El verificador genera la configuración si falta, construye e inicia el entorno, realiza pruebas de escritura y lectura, reinicia el servicio de foro y deja los contenedores activos. Revisa el último JSON en `evidencias/oracle`. Solo un resultado con `completo` igual a `true` acredita esa ejecución.

- Foro en http://localhost:8080 y correo de laboratorio en http://localhost:8025.
- Cuentas locales de prueba `miembro@foro.local`, `moderador@foro.local` y `admin@foro.local`. Las tres usan `ForoDemo2026!`.
- En [la guía de ejecución](documentacion/01_Ejecucion.md) se detallan la preparación de SonarQube fuera de Docker, las pruebas y las consultas SQL.

## Resultados de S8

| Comprobación | Resultado | Evidencia |
|---|---|---|
| Angular, Karma y Jasmine | 99 aprobadas | [XML](evidencias/sonar-test-execution.xml) y [cobertura HTML](evidencias/cobertura/index.html) |
| SonarQube local | 99,8 % global, mínimo 80 % | [Panel](evidencias/sonarqube/dashboard.png) y [métricas](evidencias/sonarqube/resultado.json) |
| Spring Boot | 41 pruebas aprobadas | [Registro de Maven](evidencias/01_backend.log) |
| Integración con H2 | 75 solicitudes de Postman, 136 aserciones y 17 comprobaciones en Chromium | [HTTP](evidencias/09_integracion_http.json) y [navegador](evidencias/10_navegador.json) |
| Docker Compose y Oracle | Validación de configuración de seis servicios. Ejecución con Oracle pendiente en Docker Desktop | [Configuración verificada](evidencias/03_compose.json) |

El informe y el guion de Kaltura están en `documentacion`. El código de la interfaz se encuentra en `frontend`, los tres servicios en `microservicios`, la plantilla Maven en `arquetipo` y los scripts de Oracle en `database`. Las colecciones están en `postman`. Los documentos y resultados de `antecedentes/semana5` son históricos.

El ZIP incluye el historial local. Para revisarlo desde la carpeta extraída, ejecuta `git clone historial-desarrollo.bundle ../NexoHistorial` y luego `git -C ../NexoHistorial log --graph --oneline --all`. GitHub conserva la rama anterior y agrupa los cambios de S8 en código y documentación.
