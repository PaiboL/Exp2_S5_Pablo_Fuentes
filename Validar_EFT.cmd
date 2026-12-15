@echo off
setlocal
cd /d "%~dp0"
echo Foro Nexo - Prueba local de Docker Desktop y Oracle
echo Espera a que Docker Desktop este iniciado antes de continuar.
pause
where py >nul 2>&1
if errorlevel 1 (
  python scripts\preparar_entrega.py
) else (
  py -3 scripts\preparar_entrega.py
)
if errorlevel 1 (
  echo No se genero una entrega verificada. Revisa el error anterior.
  docker compose ps
) else (
  echo Abre http://localhost:8080 para la demostracion.
  start "" "%~dp0para_ava"
)
pause
