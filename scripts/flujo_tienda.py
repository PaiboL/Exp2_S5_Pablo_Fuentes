"""Prueba el mismo contrato en demo H2 y en el despliegue con Oracle."""
from uuid import uuid4


def probar_tienda(api, admin, miembro):
    marca = str(uuid4())
    ficha = dict(nombre="Artículo de prueba " + marca[:8], precio=1000, stock=5,
                 descripcion="Artículo temporal para comprobar las operaciones de la tienda.", imagen="taza")
    api("GET", "gestion/productos", miembro, esperado=403)
    assert len(api("GET", "productos", miembro)) >= 5
    creado = api("POST", "gestion/productos", admin, ficha, 201)
    recurso = "gestion/productos/" + str(creado["id"])
    try:
        ficha.update(precio=1250, version=creado["version"])
        p = api("PUT", recurso, admin, ficha)
        productos = api("GET", "productos", miembro)
        assert any(i["id"] == p["id"] and i["precio"] == 1250 for i in productos)
        linea = dict(productoId=p["id"], precio=1250, cantidad=2)
        compra = dict(referencia=marca, lineas=[linea])
        api("POST", "pedidos", miembro, dict(referencia=str(uuid4()),lineas=[linea,dict(productoId=999999999,precio=1,cantidad=1)]), 404)
        assert next(i for i in api("GET","productos",miembro) if i["id"]==p["id"])["stock"]==5
        pedido = api("POST", "pedidos", miembro, compra, 201)
        assert pedido["total"] == 2500 and pedido["estado"] == "PAGADO_SIMULADO"
        assert api("POST", "pedidos", miembro, compra, 201)["id"] == pedido["id"]
        assert next(i for i in api("GET","productos",miembro) if i["id"]==p["id"])["stock"]==3
        api("PUT", recurso, admin, ficha, 409)
        ruta = "gestion/pedidos/" + str(pedido["id"])
        api("PUT", ruta, admin, {"estado":"ENTREGADO"}, 409)
        for estado in ("LISTO","ENTREGADO"):
            assert api("PUT", ruta, admin, {"estado":estado})["estado"] == estado
        assert any(i["id"]==pedido["id"] and i["estado"]=="ENTREGADO" for i in api("GET","pedidos",miembro))
        assert all(i["id"]!=pedido["id"] for i in api("GET","pedidos",admin))
    finally:
        api("DELETE", recurso, admin, esperado=204)
    assert all(i["id"]!=creado["id"] for i in api("GET","productos",miembro))
    return int(pedido["id"]),int(creado["id"])
