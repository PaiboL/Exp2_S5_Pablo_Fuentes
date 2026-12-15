INSERT INTO fo_categorias(id,nombre,descripcion) VALUES (1,'Programacion','Java y desarrollo de software');
INSERT INTO fo_categorias(id,nombre,descripcion) VALUES (2,'Bases de datos','SQL y modelamiento de datos');
INSERT INTO fo_categorias(id,nombre,descripcion) VALUES (3,'Automatizacion','PLC y control industrial');
INSERT INTO fo_categorias(id,nombre,descripcion) VALUES (4,'Redes','Conectividad y protocolos');
INSERT INTO fo_categorias(id,nombre,descripcion) VALUES (5,'Ciberseguridad','Proteccion de sistemas');
INSERT INTO fo_temas(id,titulo,contenido,autor_id,categoria_id,creado_en) VALUES (1,'Primeros pasos con Spring Boot','Compartamos consejos para organizar controladores servicios y repositorios.',3,1,CURRENT_TIMESTAMP);
INSERT INTO fo_temas(id,titulo,contenido,autor_id,categoria_id,creado_en) VALUES (2,'Conexion a Oracle','Revisar usuario esquema y alias del Wallet antes de conectar.',3,2,CURRENT_TIMESTAMP);
INSERT INTO fo_temas(id,titulo,contenido,autor_id,categoria_id,creado_en) VALUES (3,'Comunicacion PLC y SCADA','Comparar protocolos y revisar la direccion de cada variable.',3,3,CURRENT_TIMESTAMP);
INSERT INTO fo_comentarios(id,contenido,autor_id,tema_id,creado_en) VALUES (1,'Conviene separar las responsabilidades por capas.',1,1,CURRENT_TIMESTAMP);
INSERT INTO fo_comentarios(id,contenido,autor_id,tema_id,creado_en) VALUES (2,'No incluir el Wallet ni las contrasenas en Git.',2,2,CURRENT_TIMESTAMP);
INSERT INTO fo_comentarios(id,contenido,autor_id,tema_id,creado_en) VALUES (3,'La prueba inicial puede realizarse en el laboratorio.',3,3,CURRENT_TIMESTAMP);

INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(1,'Cuaderno de laboratorio','96 hojas cuadriculadas y tapas resistentes para registrar tus prácticas.','cuaderno',5990,24,1,0);
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(2,'Taza de la comunidad','Cerámica esmaltada de 320 ml con asa amplia y acabado verde.','taza',7490,16,1,0);
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(3,'Bolso de campus','Algodón reforzado para llevar tus apuntes y materiales de clase.','bolso',8990,18,1,0);
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(4,'Agenda semanal','Planificador de seis meses sin fechas, con espacio para cada proyecto.','agenda',6490,12,1,0);
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(5,'Guía de electrónica','Fundamentos de circuitos y ejercicios resueltos para el laboratorio.','libro',12990,10,1,0);
INSERT INTO nx_productos(id,nombre,descripcion,imagen,precio,stock,activo,version) VALUES(6,'Lápices de grafito','Juego de seis lápices de distintas durezas para bocetos y diagramas.','lapices',3490,35,1,0);
