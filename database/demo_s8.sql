-- Solo lectura. Ejecutar desde el contenedor Oracle con SQL*Plus.
WHENEVER SQLERROR EXIT FAILURE
ALTER SESSION SET CONTAINER=FREEPDB1;
SET LINESIZE 150 PAGESIZE 20
COLUMN titulo FORMAT A45
COLUMN tipo FORMAT A15
SELECT COUNT(*) AS cuentas FROM USUARIOS_APP.us_usuarios;
SELECT id, titulo, autor_id, bloqueado FROM FORO_APP.fo_temas
ORDER BY id DESC FETCH FIRST 5 ROWS ONLY;
SELECT id, tema_id, autor_id, bloqueado FROM FORO_APP.fo_comentarios
ORDER BY id DESC FETCH FIRST 5 ROWS ONLY;
SELECT id, tipo, recurso_id, bloqueado FROM MODERACION_APP.mo_decisiones
ORDER BY id DESC FETCH FIRST 5 ROWS ONLY;
EXIT
