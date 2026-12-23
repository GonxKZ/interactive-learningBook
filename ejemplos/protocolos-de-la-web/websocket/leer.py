"""El saludo y las tramas que mandó Chrome 159 por un WebSocket.

En chrome.txt hay una trama por renglón. De la cuarta, que lleva 70 000 letras, solo está el principio.
"""

import sys
from pathlib import Path

from websocket import NOMBRES, respuesta_a, sacar

if sys.argv[1] == "saludo":
    saludo = Path("chrome-saludo.txt").read_text()
    renglones = saludo.splitlines()
    print("\n".join(r for r in renglones if not r.startswith(("User-Agent", "Accept", "Cookie", "Pragma", "Cache"))))
    clave = next(r.split(": ")[1] for r in renglones if r.startswith("Sec-WebSocket-Key"))
    print("El servidor tiene que contestar", respuesta_a(clave))
    print(f"El saludo entero son {sum(len(r) + 2 for r in renglones)} bytes.")

# region lector
if sys.argv[1] == "tramas":
    for renglon in Path("chrome.txt").read_text().splitlines():
        datos, i = bytes.fromhex(renglon.rstrip(".")), 0

        def leer(cuantos):
            global i
            i += cuantos
            return datos[i - cuantos : i]

        tipo, ultima, mascara, carga = sacar(leer)
        cabecera = 2 + {126: 2, 127: 8}.get(datos[1] & 0x7F, 0) + len(mascara)
        print(f"{NOMBRES[tipo]:8} cabecera de {cabecera:2}: {datos[:cabecera].hex(' ')}")
        print(f"         viaja {datos[cabecera:][:8].hex(' ')}, y es {carga[:8]!r}")
# endregion lector
