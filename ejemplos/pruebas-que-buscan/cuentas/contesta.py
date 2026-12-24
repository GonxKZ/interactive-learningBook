"""Le hace preguntas a un programa como `calcula`, muchas de una vez."""

import subprocess


def contesta(casos, programa="./calcula"):
    """Lo que ha dicho de cada caso. Si muere en uno, la lista acaba con esa muerte."""
    lineas = "".join(f"{a} {signo} {b}\n" for a, signo, b in casos)
    hecho = subprocess.run([programa], input=lineas, capture_output=True, text=True)
    respuestas = hecho.stdout.splitlines()
    if hecho.returncode < 0:
        respuestas.append(f"muere con la señal {-hecho.returncode}")
    return respuestas


def a_mano():
    """Los casos de `a-mano.txt`, cada uno con lo que tiene que salir."""
    for linea in open("a-mano.txt"):
        cuenta, esperado = linea.strip().split(" = ")
        a, signo, b = cuenta.split()
        yield (int(a), signo, int(b)), esperado
