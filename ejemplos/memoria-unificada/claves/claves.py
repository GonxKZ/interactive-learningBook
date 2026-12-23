import random

NUMEROS = 3_000_000_000  # de 4 bytes, ordenados
POR_PAGINA = 1024

random.seed(1)
tocadas = set()
for _ in range(1000):
    clave = random.randrange(NUMEROS)  # la posición donde está
    desde, hasta = 0, NUMEROS
    while desde < hasta:
        medio = (desde + hasta) // 2
        tocadas.add(medio // POR_PAGINA)
        if medio == clave:
            break
        if medio < clave:
            desde = medio + 1
        else:
            hasta = medio

trozos = {pagina // 16 for pagina in tocadas}  # cada fallo trae 64 KiB
print(f"páginas distintas: {len(tocadas):6}  {len(tocadas) * 4096 / 1e6:6.0f} MB")
print(f"trozos de 64 KiB:  {len(trozos):6}  {len(trozos) * 65536 / 1e6:6.0f} MB")
