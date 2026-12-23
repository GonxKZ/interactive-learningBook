"""python3 diferencial.py a-medias|sin-signo|con-signo cuantos

Escribe programas de C al azar, los compila con GCC y con Clang, compara lo que dicen y le pasa UBSan a cada uno."""

import random
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

como, cuantos = sys.argv[1], int(sys.argv[2])
TIPO = "int" if como == "con-signo" else "unsigned"
U = "u" if como == "sin-signo" else ""  # detrás de un número, para que sea `unsigned`


# region: escribe
def expresion(azar, hondo):
    if hondo == 0:
        return azar.choice(["a", "b", "c", str(azar.randrange(10)) + U, "2147483647" + U])
    x, y = expresion(azar, hondo - 1), expresion(azar, hondo - 1)
    signo = azar.choice(["+", "-", "*", "<", ">", "=="])
    compara = signo in ("<", ">", "==")  # lo que da una comparación es un `int`
    return f"{'(unsigned)' if U and compara else ''}({x} {signo} {y})"


def programa(azar):
    lineas = []
    for _ in range(6):
        cambia = f"{azar.choice('abc')} = {expresion(azar, 2)};"
        lineas.append(azar.choice([cambia, f"if ({expresion(azar, 2)}) {cambia}"]))
    cuerpo = "\n        ".join(lineas)
    return f"""#include <stdio.h>
int main(int cuantos, char *[]) {{
    {TIPO} a = ({TIPO})cuantos, b = 2, c = 3;
    for (int i = 0; i < 5; i++) {{
        {cuerpo}
    }}
    printf("%u %u %u\\n", (unsigned)a, (unsigned)b, (unsigned)c);
}}
"""
# endregion


def dice(donde, compilador, *opciones):
    orden = [compilador, "-std=c23", "-w", "-O2", *opciones, "prueba.c", "-o", "prueba"]
    subprocess.run(orden, check=True, cwd=donde)
    hecho = subprocess.run([f"{donde}/prueba"], capture_output=True, text=True)
    return hecho.stdout, hecho.stderr


def compara(texto):
    """Si dicen cosas distintas, y si UBSan se queja."""
    with tempfile.TemporaryDirectory() as donde:
        open(f"{donde}/prueba.c", "w").write(texto)
        distintos = dice(donde, "gcc")[0] != dice(donde, "clang")[0]
        return distintos, "runtime error" in dice(donde, "clang", "-fsanitize=undefined")[1]


azar = random.Random(7)
programas = [programa(azar) for _ in range(cuantos)]
with ThreadPoolExecutor(4) as cuatro_a_la_vez:
    vistos = list(cuatro_a_la_vez.map(compara, programas))
distintos = [texto for texto, (son_distintos, _) in zip(programas, vistos) if son_distintos]
print(f"{como}: {cuantos} programas, {len(distintos)} con salidas distintas")
print(f"UBSan se queja de {sum(queja for _, queja in vistos)}")
if distintos:
    print(f"de los distintos, se queja de {vistos.count((True, True))}")
    open("primero.c", "w").write(distintos[0])
