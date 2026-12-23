"""Cuántos mensajes cuesta cada una, contados y con la fórmula."""
import dosfases
import paxos_commit as pc
from red import Red


def dos(n):
    red = Red(lambda a, b: 1)
    todos = [dosfases.Participante(red, s) for s in range(n)]
    dosfases.Coordinador(red, 0, todos).empieza()
    red.corre()
    return red.mensajes, max(p.supo for p in todos), todos


def paxos(n, f, rapida=False):
    red = Red(lambda a, b: 1)
    todos = [pc.Participante(red, s, f + 1) for s in range(n)]
    aceptan = [pc.Aceptador(red, s, n) for s in range(2 * f + 1)]
    lider = pc.Lider(red, 0, todos, aceptan)
    for p in todos:                  # sin averías basta con F + 1
        red.manda(0, p.sitio, p.prepara, aceptan[:f + 1],
                  todos if rapida else [lider])
    red.corre()
    return red.mensajes, max(p.supo for p in todos), todos


print("                       N = 3         N = 5        N = 20")
print("                    F=1   F=2     F=1   F=2     F=1   F=2")
for nombre, cuesta, formula in (
        ("dos fases", lambda n, f: dos(n), lambda n, f: 3 * n - 3),
        ("Paxos Commit", paxos, lambda n, f: n * (f + 3) - 3),
        ("Paxos Commit rápido", lambda n, f: paxos(n, f, True),
         lambda n, f: (n - 1) * (2 * f + 3))):
    fila = []
    for n in (3, 5, 20):
        for f in (1, 2):
            if 2 * f + 1 > n:
                fila.append("    -")
                continue
            mensajes, _, todos = cuesta(n, f)
            assert mensajes == formula(n, f), (nombre, n, f, mensajes)
            assert all(p.estado == "confirmada" for p in todos)
            fila.append(f"{mensajes:5}")
    print(f"{nombre:19}{fila[0]}{fila[1]}  {fila[2]}{fila[3]}"
          f"  {fila[4]}{fila[5]}")
n, f = 5, 0
assert dos(n)[0] == paxos(n, 0)[0] == paxos(n, 0, True)[0] == 3 * n - 3
print("con F = 0 y N = 5:", dos(5)[0], "y", paxos(5, 0)[0])
