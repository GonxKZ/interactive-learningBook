"""python3 diferencial.py sin-signo|con-signo cuantos

Escribe programas de C al azar, los compila con GCC y con Clang y compara lo que dicen."""

import random
import subprocess
import sys

como, cuantos = sys.argv[1], int(sys.argv[2])
TIPO = {"sin-signo": "unsigned", "con-signo": "int"}[como]


# region: escribe
def expresion(azar, hondo):
    if hondo == 0:
        return azar.choice(["a", "b", "c", str(azar.randrange(10)), "2147483647"])
    x, y = expresion(azar, hondo - 1), expresion(azar, hondo - 1)
    return f"({x} {azar.choice(['+', '-', '*', '<', '>', '=='])} {y})"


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


def dice(compilador, *opciones):
    orden = [compilador, "-std=c23", "-w", "-O2", *opciones, "prueba.c", "-o", "prueba"]
    subprocess.run(orden, check=True)
    hecho = subprocess.run(["./prueba"], capture_output=True, text=True)
    return hecho.stdout, hecho.stderr


azar = random.Random(7)
distintos = con_queja = 0
for _ in range(cuantos):
    texto = programa(azar)
    open("prueba.c", "w").write(texto)
    if dice("gcc")[0] != dice("clang")[0]:
        distintos += 1
        con_queja += "runtime error" in dice("clang", "-fsanitize=undefined")[1]
        if distintos == 1:
            open("primero.c", "w").write(texto)
print(f"{como}: {cuantos} programas, {distintos} con salidas distintas")
if distintos:
    print(f"de esos, UBSan se queja de {con_queja}")
