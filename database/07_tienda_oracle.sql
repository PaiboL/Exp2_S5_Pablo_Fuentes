-- Ejecutar una vez como FORO_APP en un esquema de S8 o desde foro_install.sql al inicializar.
CREATE SEQUENCE nx_producto_seq START WITH 100 INCREMENT BY 1 NOCACHE;
CREATE SEQUENCE nx_pedido_seq START WITH 1 INCREMENT BY 1 NOCACHE;
CREATE TABLE nx_productos (
 id NUMBER(19) PRIMARY KEY, nombre VARCHAR2(80 CHAR) NOT NULL UNIQUE, descripcion VARCHAR2(250 CHAR) NOT NULL,
 imagen VARCHAR2(20 CHAR) NOT NULL, precio NUMBER(19) NOT NULL CHECK(precio > 0),
 stock NUMBER(10) NOT NULL CHECK(stock >= 0), activo NUMBER(1) NOT NULL CHECK(activo IN (0,1)), version NUMBER(19) NOT NULL);
CREATE TABLE nx_pedidos (
 id NUMBER(19) PRIMARY KEY, cliente NUMBER(19) NOT NULL, referencia VARCHAR2(36 CHAR) NOT NULL,
 estado VARCHAR2(20 CHAR) NOT NULL CHECK(estado IN ('PAGADO_SIMULADO','LISTO','ENTREGADO')),
 total NUMBER(19) NOT NULL CHECK(total>0), fecha TIMESTAMP(6) NOT NULL, UNIQUE(cliente,referencia));
CREATE TABLE nx_detalles (
 pedido_id NUMBER(19) REFERENCES nx_pedidos(id), producto_id NUMBER(19) REFERENCES nx_productos(id),
 nombre VARCHAR2(80 CHAR) NOT NULL, precio NUMBER(19) NOT NULL, cantidad NUMBER(10) NOT NULL CHECK(cantidad>0),
 PRIMARY KEY(pedido_id,producto_id));
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(1,'Cuaderno de laboratorio','96 hojas cuadriculadas y tapas resistentes para registrar tus prácticas.','cuaderno',5990,24,1,0);
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(2,'Taza de la comunidad','Cerámica esmaltada de 320 ml con asa amplia y acabado verde.','taza',7490,16,1,0);
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(3,'Bolso de campus','Algodón reforzado para llevar tus apuntes y materiales de clase.','bolso',8990,18,1,0);
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(4,'Agenda semanal','Planificador de seis meses sin fechas, con espacio para cada proyecto.','agenda',6490,12,1,0);
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(5,'Guía de electrónica','Fundamentos de circuitos y ejercicios resueltos para el laboratorio.','libro',12990,10,1,0);
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(6,'Lápices de grafito','Juego de seis lápices de distintas durezas para bocetos y diagramas.','lapices',3490,35,1,0);
COMMIT;
