"""La cuenta de una petición a un servidor a 80 ms de ida y vuelta, y lo que la acorta."""

VUELTA, SERVIDOR = 80, 100
ENTERA = {"DNS": 50, "TCP": VUELTA, "TLS": 2 * VUELTA, "petición y respuesta": VUELTA, "servidor": SERVIDOR}
CASOS = {
    "como en 2013": ENTERA,
    "con TLS 1.3": ENTERA | {"TLS": VUELTA},
    "con HTTP/3, que junta TCP y TLS": ENTERA | {"TCP": 0, "TLS": VUELTA},
    "por una conexión que ya estaba abierta": ENTERA | {"DNS": 0, "TCP": 0, "TLS": 0},
}
for nombre, partes in CASOS.items():
    total = sum(partes.values())
    print(f"{total:3} ms  {nombre}. El servidor pone el {100 * SERVIDOR / total:.0f} %")
