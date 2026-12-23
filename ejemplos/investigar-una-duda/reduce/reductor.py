"""Quita líneas de un programa mientras siga haciendo algo distinto con -O0 y con -O2."""

import pathlib
import subprocess
import sys
import tempfile


def ejecuta(texto, *opciones):
    """Lo que escribe el programa y sus quejas, o None si no compila."""
    with tempfile.TemporaryDirectory() as carpeta:
        fuente = pathlib.Path(carpeta, "caso.c")
        fuente.write_text(texto)
        programa = f"{carpeta}/caso"
        orden = ["clang", "-std=c23", *opciones, str(fuente), "-o", programa]
        if subprocess.run(orden, capture_output=True).returncode != 0:
            return None
        hecho = subprocess.run([programa], capture_output=True, timeout=5)
        return hecho.stdout, hecho.stderr


# region: distinto
def distinto(lineas, *opciones):
    texto = "\n".join(lineas) + "\n"
    sin_optimizar = ejecuta(texto, "-O0", *opciones)
    return sin_optimizar is not None and sin_optimizar != ejecuta(texto, "-O2", *opciones)
# endregion


# region: sano
def distinto_y_sano(lineas):
    return distinto(lineas, "-Werror=return-type", "-Werror=uninitialized")
# endregion


# region: desborda
def distinto_y_desborda(lineas):
    vigilado = ejecuta("\n".join(lineas) + "\n", "-fsanitize=undefined")
    return vigilado is not None and b"signed integer overflow" in vigilado[1] and distinto(lineas)
# endregion


# region: ddmin
def ddmin(lineas, falla):
    trozos = 2
    while len(lineas) > 1:
        largo = -(-len(lineas) // trozos)  # hacia arriba
        for i in range(0, len(lineas), largo):
            resto = lineas[:i] + lineas[i + largo:]
            if falla(resto):
                lineas, trozos = resto, max(trozos - 1, 2)
                break
        else:
            if largo == 1:
                break
            trozos = min(trozos * 2, len(lineas))
    return lineas
# endregion


pruebas = 0


def contando(criterio):
    def prueba(lineas):
        global pruebas
        pruebas += 1
        return criterio(lineas)

    return prueba


lineas = [linea for linea in open(sys.argv[1]).read().splitlines() if linea]
criterio = {"distinto": distinto, "sano": distinto_y_sano, "desborda": distinto_y_desborda}[sys.argv[2]]
assert criterio(lineas)
quedan = ddmin(lineas, contando(criterio))
print(f"// de {len(lineas)} líneas quedan {len(quedan)}, en {pruebas} pruebas")
print("\n".join(quedan))
