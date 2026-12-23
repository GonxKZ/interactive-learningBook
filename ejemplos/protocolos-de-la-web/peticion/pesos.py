"""Lo que pesa cada renglón de una petición de Chrome 159 que pide 100 bytes."""

from pathlib import Path

renglones = Path("chrome.txt").read_text().splitlines()
pesos = [(len(renglon) + 2, renglon) for renglon in renglones]
total = sum(peso for peso, _ in pesos)
for peso, renglon in sorted(pesos, reverse=True, key=lambda par: par[0]):
    print(f"{peso:4}  {renglon if len(renglon) < 74 else renglon[:70] + '...'}")
print(f"{total:4}  en total")

print(f"De una pieza a otra solo cambia la cifra de la ruta: 1 byte de {total}.")
print(f"Ochenta y ocho peticiones así son {88 * total:,} bytes de subida.".replace(",", "\u202f"))
