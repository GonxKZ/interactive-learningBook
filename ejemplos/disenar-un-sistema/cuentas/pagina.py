"""Cien fotos de 100 KB, según de dónde salgan."""

# region: tabla
# De la tabla del System Design Primer, en segundos.
UN_SALTO_DEL_DISCO = 10e-3
UN_MEGA_DEL_DISCO = 30e-3
UNA_LECTURA_DEL_SSD = 150e-6
UN_MEGA_DEL_SSD = 1e-3
UN_MEGA_DE_MEMORIA = 250e-6
# endregion

FOTOS, MEGAS = 100, 0.1
todo = FOTOS * MEGAS

# region: sitios
sitios = {
    "de un disco que gira": FOTOS * UN_SALTO_DEL_DISCO
    + todo * UN_MEGA_DEL_DISCO,
    "de un SSD": FOTOS * UNA_LECTURA_DEL_SSD + todo * UN_MEGA_DEL_SSD,
    "de la memoria": todo * UN_MEGA_DE_MEMORIA,
    "por la línea de casa, a 100 Mb/s": todo * 8 / 100,
}
# endregion

for nombre, tarda in sitios.items():
    print(f"{nombre:34}{1000 * tarda:8.1f} ms")

print()
for potencia, nombre in (10, "KB"), (20, "MB"), (30, "GB"), (40, "TB"), (
        50, "PB"):
    de_mas = 100 * (2**potencia / 10 ** (3 * potencia // 10) - 1)
    print(f"2^{potencia} frente a un {nombre}, {de_mas:4.1f} % más")
