from hashlib import blake2b
from random import Random

azar = Random(1970)
SILABAS = [c + v for c in "bcdfglmnprst" for v in "aeiou"]


def palabra():
    return "".join(azar.choices(SILABAS, k=azar.randint(2, 6)))


def dos_hashes(clave):
    h = blake2b(clave.encode(), digest_size=16).digest()
    return int.from_bytes(h[:8]), int.from_bytes(h[8:]) | 1


# Medio millón de palabras inventadas. Para una de cada diez no valen las
# reglas, y hay que ir al disco a mirar cómo se parte.
palabras = {}
while len(palabras) < 500_000:
    palabras[palabra()] = None
palabras = list(palabras)
azar.shuffle(palabras)
raras = set(palabras[:50_000])
hashes = {p: dos_hashes(p) for p in palabras}


def viajes(m, k):
    filtro = bytearray(m)
    for p in raras:
        a, b = hashes[p]
        for i in range(k):
            filtro[(a + i * b) % m] = 1
    return sum(all(filtro[(a + i * b) % m] for i in range(k))
               for a, b in hashes.values())


print("las raras, letra a letra:", 8 * sum(map(len, raras)), "bits")
print("bits del filtro  sitios  viajes  se ahorra  según Bloom")
tabla = ((72_800, 1, "45,0"), (145_600, 2, "67,5"), (218_400, 3, "78,7"),
         (291_200, 4, "84,4"), (364_000, 5, "87,2"), (509_800, 6, "88,5"),
         (436_800, 6, ""))
for m, k, bloom in tabla:
    van = viajes(m, k)
    ahorra = f"{100 - van / 5000:.1f}".replace(".", ",")
    print(f"{m:>15}{k:>8}{van:>8}{ahorra:>9} %{bloom:>11}"
          + " %" * bool(bloom))
