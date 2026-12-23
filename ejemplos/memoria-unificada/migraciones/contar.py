import sqlite3

MOTIVO = {1: "lo pide el prefetch", 2: "un fallo", 3: "por si acaso"}

base = sqlite3.connect("registro.sqlite")
viajes = base.execute(
    """SELECT copyKind = 11, migrationCause, bytes, end - start, virtualAddress
       FROM CUPTI_ACTIVITY_KIND_MEMCPY WHERE copyKind IN (11, 12) ORDER BY start"""
).fetchall()

[(kernel,)] = base.execute("SELECT (end - start) / 1e6 FROM CUPTI_ACTIVITY_KIND_KERNEL")
print(f"el kernel dura {kernel:.1f} ms\n")
for sube, nombre in (1, "suben"), (0, "bajan"):
    suyos = [viaje for viaje in viajes if viaje[0] == sube]
    print(f"{nombre} {sum(v[2] for v in suyos) / 2**20:5.0f} MiB en {len(suyos):4} viajes")
    for motivo, texto in MOTIVO.items():
        estos = [v for v in suyos if v[1] == motivo]
        if estos:
            mib = sum(v[2] for v in estos) / 2**20
            ms = sum(v[3] for v in estos) / 1e6
            print(f"   {texto:<20}{len(estos):5}{mib:7.1f} MiB{ms:7.1f} ms")
