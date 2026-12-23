import sqlite3

TROZOS = 4
registro = sqlite3.connect("registro.sqlite")
copias = "select start, end from CUPTI_ACTIVITY_KIND_MEMCPY where copyKind = {} order by start"
filas = {
    "sube": registro.execute(copias.format(1)).fetchall()[-TROZOS:],
    "calcula": registro.execute("select start, end from CUPTI_ACTIVITY_KIND_KERNEL order by start").fetchall()[-TROZOS:],
    "baja": registro.execute(copias.format(2)).fetchall()[-TROZOS:],
}
principio = min(desde for fila in filas.values() for desde, _ in fila)
final = max(hasta for fila in filas.values() for _, hasta in fila)
for nombre, fila in filas.items():
    dibujo = ""
    for trozo, (desde, hasta) in enumerate(fila, 1):
        # Un carácter por milisegundo.
        dibujo = dibujo.ljust(round((desde - principio) / 1e6)) + str(trozo) * round((hasta - desde) / 1e6)
    print(f"{nombre:8}|{dibujo}")
print(f"total: {(final - principio) / 1e6:.0f} ms")
