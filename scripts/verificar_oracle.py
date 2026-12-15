"""Comprueba Docker y Oracle a través de Nginx y SQL*Plus. Solo usa datos de laboratorio."""
import json
from flujo_tienda import probar_tienda
import os
from pathlib import Path
import secrets
import subprocess
import sys
import time
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://127.0.0.1:8080"
OUT = ROOT / "evidencias" / "oracle"
pasos = []


def comprobar(valido, descripcion):
    if not valido:
        raise RuntimeError(descripcion)
    pasos.append(descripcion)
    print("OK", descripcion)


def compose(*args, entrada=None):
    proc = subprocess.run(["docker", "compose", *args], cwd=ROOT,
                          text=True, encoding="utf-8", errors="replace", input=entrada, capture_output=entrada is not None)
    if proc.returncode:
        raise RuntimeError("Falló docker compose " + args[0] + ". Revisa docker compose ps y los logs.")
    return proc.stdout


def api(metodo, ruta, token=None, datos=None, esperado=200):
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    if datos is not None:
        headers["Content-Type"] = "application/json"
    cuerpo = json.dumps(datos).encode() if datos is not None else None
    req = Request(BASE + "/api/" + ruta, data=cuerpo, headers=headers, method=metodo)
    try:
        with urlopen(req, timeout=20) as r:
            estado, raw = r.status, r.read()
    except HTTPError as e:
        estado, raw = e.code, e.read()
    comprobar(estado == esperado, f"{metodo} /api/{ruta} HTTP {estado} (esperado {esperado})")
    return json.loads(raw) if raw and estado < 400 else None


def login(cuenta):
    return api("POST", "auth/login", datos={"email": cuenta + "@foro.local",
               "password": os.getenv("NEXO_DEMO_PASSWORD", "ForoDemo2026!")})["accessToken"]


def sql_uno(sentencia, nombre):
    script = f"""
whenever oserror exit failure
whenever sqlerror exit failure
connect / as sysdba
alter session set container=FREEPDB1;
set pagesize 0 feedback off heading off verify off echo off
SELECT 'NEXO=' || COUNT(*) FROM {sentencia};
exit
"""
    resultado = compose("exec", "-T", "oracle", "sqlplus", "-s", "/nolog", entrada=script)
    comprobar("NEXO=1" in resultado.split(), "SQL Oracle confirma " + nombre)


def ejecutar():
    if not (ROOT / ".env").exists():
        subprocess.run([sys.executable, "scripts/configurar.py"], cwd=ROOT, check=True)
    compose("config", "--quiet")
    compose("up", "--build", "-d", "--wait", "--wait-timeout", "900")
    compose("ps")
    with urlopen(BASE, timeout=10) as r:
        comprobar(b"<app-root" in r.read(), "Nginx sirve la aplicación Angular")
    admin, miembro = login("admin"), login("miembro")
    usuario = int(api("GET", "usuarios/me", miembro)["id"])
    sql_uno(f"USUARIOS_APP.us_usuarios WHERE id={usuario}", "cuenta del miembro")
    orden, producto = probar_tienda(api, admin, miembro)
    sql_uno(f"FORO_APP.nx_pedidos WHERE id={orden} AND cliente={usuario} AND total=2500 AND estado='ENTREGADO'", "pedido simulado entregado")
    sql_uno(f"FORO_APP.nx_detalles WHERE pedido_id={orden} AND producto_id={producto} AND cantidad=2", "detalle del pedido")
    sql_uno(f"FORO_APP.nx_productos WHERE id={producto} AND stock=3 AND activo=0", "descuento de dos unidades y retiro del artículo")
    categorias = api("GET", "categorias", miembro)
    comprobar(len(categorias) >= 5, "Al menos cinco categorías")
    api("GET", "moderaciones", miembro, esperado=403)
    nombre = "Verificacion S9 " + secrets.token_hex(6)
    datos = {"titulo": nombre, "contenido": "Conversación de prueba para verificar la persistencia.",
             "categoriaId": categorias[0]["id"]}
    tema = int(api("POST", "temas", miembro, datos, 201)["id"])
    comentario = decision = None
    try:
        datos["titulo"] += " editado"
        api("PUT", f"temas/{tema}", miembro, datos)
        comentario = int(api("POST", f"temas/{tema}/comentarios", miembro,
                             {"contenido":"Respuesta de prueba de S9."}, 201)["id"])
        sql_uno(f"FORO_APP.fo_temas WHERE id={tema} AND titulo='{datos['titulo']}'", "edición del tema")
        sql_uno(f"FORO_APP.fo_comentarios WHERE id={comentario} AND tema_id={tema}", "comentario relacionado")
        decision = int(api("POST", "moderaciones", admin, {"tipo":"COMENTARIO","recursoId":comentario,
                           "motivo":"Comprobación de moderación S9"}, 201)["id"])
        api("GET", f"comentarios/{comentario}", miembro, esperado=404)
        sql_uno(f"MODERACION_APP.mo_decisiones WHERE id={decision} AND bloqueado=1", "decisión activa")
        sql_uno(f"FORO_APP.fo_comentarios WHERE id={comentario} AND bloqueado=1", "bloqueo en el foro")
        api("DELETE", f"moderaciones/{decision}", admin, esperado=204)
        decision = None
        api("GET", f"comentarios/{comentario}", miembro)
        # Reiniciar el proceso Java descarta su memoria sin eliminar el volumen de Oracle.
        compose("restart", "foro")
        for _ in range(90):
            try:
                with urlopen("http://127.0.0.1:8082/actuator/health", timeout=3) as r:
                    if json.load(r)["status"] == "UP":
                        break
            except OSError:
                pass
            time.sleep(2)
        else:
            raise RuntimeError("Foro no quedó disponible tras reiniciarlo")
        comprobar(any(p["id"] == orden for p in api("GET","pedidos",miembro)), "El pedido permanece tras reiniciar el servicio comercial")
        ver = api("GET", f"temas/{tema}", miembro)
        comprobar(ver["titulo"] == datos["titulo"], "La modificación permanece tras reiniciar foro")
    finally:
        if decision is not None:
            api("DELETE", f"moderaciones/{decision}", admin, esperado=204)
        if comentario is not None:
            api("DELETE", f"comentarios/{comentario}", miembro, esperado=204)
        api("DELETE", f"temas/{tema}", miembro, esperado=204)
    api("GET", f"temas/{tema}", miembro, esperado=404)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True, parents=True)
    fecha = datetime.now(timezone.utc)
    archivo = OUT / (fecha.strftime("%Y%m%dT%H%M%SZ") + ".json")
    ok = False
    try:
        ejecutar()
        ok = True
    finally:
        archivo.write_text(json.dumps({"fecha": fecha.isoformat(), "completo": ok,
            "entorno":"Docker Compose, Oracle FREEPDB1 y API vía Nginx", "pasos":pasos},
            ensure_ascii=False, indent=2), encoding="utf-8")
        print("Resultado:", archivo)

