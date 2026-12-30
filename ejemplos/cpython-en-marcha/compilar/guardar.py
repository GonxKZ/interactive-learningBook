"""Importar `mitad.py`, importarla otra vez y cambiarla sin que Python se entere."""
import marshal
import os
import pathlib
import subprocess
import sys
import tempfile

CON_UN_3 = """\
def mitad(x):
    if x > 2 * 3:
        return x / 2
    return 0
"""
CON_UN_4 = CON_UN_3.replace("2 * 3", "2 * 4")
UN_SEGUNDO = 10**9


def importar(titulo, texto):
    """La importa un proceso nuevo, que va contando lo que mira."""
    orden = [sys.executable, "-v", "-c", "import mitad; print(mitad.mitad(7))"]
    hecho = subprocess.run(orden, capture_output=True, text=True, cwd=texto.parent, check=True)
    print(f"[{titulo}] en el archivo pone {texto.read_text().splitlines()[1].strip()}")
    for linea in hecho.stderr.splitlines():
        if "mitad" in linea and any(una in linea for una in ("matches", "stale", "created")):
            print("  ", linea.replace(f"{texto.parent}/", ""))
    print("   mitad(7) da", hecho.stdout.strip())


with tempfile.TemporaryDirectory() as carpeta:
    texto = pathlib.Path(carpeta) / "mitad.py"
    texto.write_text(CON_UN_3)
    importar("la primera vez", texto)

    [guardado] = (texto.parent / "__pycache__").iterdir()
    datos = guardado.read_bytes()
    numeros = [int.from_bytes(datos[i : i + 4], "little") for i in (4, 8, 12)]
    print("   versión", int.from_bytes(datos[:2], "little"), "y detrás", datos[2:4], "· marcas", numeros[0])
    print("   la hora es la del texto, en segundos:", numeros[1] == int(texto.stat().st_mtime))
    print("   y el tamaño también:", numeros[2] == texto.stat().st_size == len(CON_UN_3), len(CON_UN_3))
    dentro = marshal.loads(datos[16:])
    print("   lo demás es el código de", dentro.co_name, "con el de", dentro.co_consts[0].co_name, "dentro")

    importar("otra vez", texto)

    empieza = texto.stat().st_mtime_ns // UN_SEGUNDO * UN_SEGUNDO
    texto.write_text(CON_UN_4)
    os.utime(texto, ns=(empieza, empieza + UN_SEGUNDO // 2))
    importar("cambiada en el mismo segundo", texto)

    os.utime(texto, ns=(empieza, empieza + 60 * UN_SEGUNDO))
    importar("guardada otra vez un minuto después", texto)
