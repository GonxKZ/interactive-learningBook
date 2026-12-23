import sqlite3

DOS_MIB = 2 << 20

base = sqlite3.connect("registro.sqlite")
viajes = base.execute(
    """SELECT virtualAddress, bytes, migrationCause
       FROM CUPTI_ACTIVITY_KIND_MEMCPY WHERE copyKind = 12 ORDER BY start"""
).fetchall()
bloque = viajes[len(viajes) // 2][0] // DOS_MIB  # uno de en medio
print("la CPU toca      falla     por si acaso")
for direccion, bytes, motivo in viajes:
    if direccion // DOS_MIB == bloque:
        kib = bytes // 1024
        if motivo == 2:
            print(f"{direccion % DOS_MIB // 1024:7} KiB {kib:6} KiB", end="")
        else:
            print(f"{kib:10} KiB")
