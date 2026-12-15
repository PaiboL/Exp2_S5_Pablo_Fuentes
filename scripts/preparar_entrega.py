"""Solo genera la copia de entrega si acaba de finalizar la prueba de Oracle."""
from datetime import datetime
from pathlib import Path
import json
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
NOMBRE = "EFT_S9_Pablo_Fuentes"


def archivos():
    lista = ROOT / "archivos_entrega.txt"
    if lista.is_file():
        rutas = lista.read_text(encoding="utf-8").splitlines() + [lista.name]
    else:
        rutas = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode().split("\0")[:-1]
    for ruta in rutas:
        path = ROOT / ruta
        if (not path.resolve().is_relative_to(ROOT) or path.is_symlink() or not path.is_file()
                or (path.name.startswith(".env") and path.name != ".env.example") or ".git" in path.parts):
            raise RuntimeError("Revisa la ruta de entrega " + ruta)
        yield path


def comprimir(evidencia):
    if not json.loads(evidencia.read_text(encoding="utf-8"))["completo"]:
        raise RuntimeError("La comprobación no se completó.")
    destino = ROOT / "para_ava" / datetime.now().strftime("%Y%m%d-%H%M%S")
    destino.mkdir(parents=True)
    salida = destino / (NOMBRE + ".zip")
    with zipfile.ZipFile(salida, "x", zipfile.ZIP_DEFLATED) as z:
        for path in set(archivos()) | {evidencia}:
            z.write(path, NOMBRE + "/" + path.relative_to(ROOT).as_posix())
    with zipfile.ZipFile(salida) as z:
        if z.testzip() is not None:
            raise RuntimeError("Error de integridad del ZIP")
    print("ZIP verificado para adjuntar al AVA:", salida)


if __name__ == "__main__":
    carpeta = ROOT / "evidencias/oracle"
    anteriores = set(carpeta.glob("*.json"))
    subprocess.run([sys.executable, "scripts/verificar_oracle.py"], cwd=ROOT, check=True)
    nuevos = set(carpeta.glob("*.json")) - anteriores
    if len(nuevos) != 1:
        raise RuntimeError("No hay un resultado nuevo inequívoco.")
    comprimir(nuevos.pop())
