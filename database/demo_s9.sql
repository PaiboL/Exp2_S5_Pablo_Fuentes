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
COLUMN nombre FORMAT A35
COLUMN estado FORMAT A20
SELECT id,nombre,precio,stock,activo FROM FORO_APP.nx_productos ORDER BY id DESC FETCH FIRST 10 ROWS ONLY;
SELECT p.id,p.cliente,p.estado,p.total,d.nombre,d.cantidad,d.precio
FROM FORO_APP.nx_pedidos p JOIN FORO_APP.nx_detalles d ON d.pedido_id=p.id
ORDER BY p.id DESC FETCH FIRST 10 ROWS ONLY;
EXIT
