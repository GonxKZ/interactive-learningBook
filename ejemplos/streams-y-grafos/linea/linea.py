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
# Un carácter por milisegundo. El número dice qué trozo empieza ahí.
mitades = range(principio + 500_000, final, 1_000_000)
for nombre, fila in filas.items():
    dibujo = ""
    antes = 0
    for ahora in mitades:
        trozo = next((t for t, (desde, hasta) in enumerate(fila, 1) if desde <= ahora < hasta), 0)
        dibujo += " " if trozo == 0 else "=" if trozo == antes else str(trozo)
        antes = trozo
    print(f"{nombre:8}|{dibujo.rstrip()}")
print(f"total: {(final - principio) / 1e6:.0f} ms")
