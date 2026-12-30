"""Lo que mandó Chrome 159 por dos canales de datos, «chat» y «raton».

En chrome.txt hay un paquete de SCTP por renglón, tomado antes de cifrarlo.
"""

from pathlib import Path

from sctp import CLASES, TROZOS, datos, suma_bien, trozos

paquetes = [bytes.fromhex(renglon) for renglon in Path("chrome.txt").read_text().split()]
print(f"{sum(map(suma_bien, paquetes))} de {len(paquetes)} paquetes con la suma bien")
primero = None
for paquete in paquetes:
    for tipo, banderas, carga in trozos(paquete):
        if tipo != 0:
            print(f"{len(paquete):4} bytes  {TROZOS[tipo]}")
            continue
        numero, flujo, turno, clase, contenido = datos(carga)
        primero = numero if primero is None else primero
        marcas = "".join(letra if banderas & bit else "-" for letra, bit in (("U", 4), ("B", 2), ("E", 1)))
        if clase == 50:
            que = f"abre «{contenido[12:].decode()}», tipo {contenido[1]:#04x}" if contenido[0] == 3 else "acepta"
        else:
            que = f"{contenido[:6]!r}, {len(contenido)} bytes"
        print(f"{len(paquete):4} bytes  DATA n.º {numero - primero}  flujo {flujo}  turno {turno}  {marcas}  {CLASES[clase]:7} {que}")
