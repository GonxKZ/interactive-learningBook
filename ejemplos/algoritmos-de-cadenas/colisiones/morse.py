"""Dos textos distintos con el mismo hash, sea cual sea la base."""

import random

DOS_A_LA_64 = 2**64
PRIMO = 2**61 - 1


# region: hash
def hash_de(texto, base, modulo):
    h = 0
    for letra in texto:
        h = (h * base + ord(letra)) % modulo
    return h
# endregion


# region: morse
def morse(veces):
    """Se empieza por una «a» y se escribe detrás lo mismo con las
    letras cambiadas: a, ab, abba, abbabaab..."""
    texto, contrario = "a", "b"
    for _ in range(veces):
        texto, contrario = texto + contrario, contrario + texto
    return texto, contrario
# endregion


azar = random.Random(2012)
print("letras que hacen falta para que coincidan módulo 2**64")
for base in (31, 131, 1_000_003, azar.randrange(DOS_A_LA_64) | 1):
    veces = 0
    while len({hash_de(t, base, DOS_A_LA_64) for t in morse(veces)}) > 1:
        veces += 1
    print(f"  base {base:<21} {2**veces:5}")

uno, otro = morse(10)
bases = [azar.randrange(256, PRIMO) for _ in range(1000)]
iguales = sum(hash_de(uno, base, PRIMO) == hash_de(otro, base, PRIMO)
              for base in bases)
print("los de 1024 letras, módulo 2**61 - 1 y con mil bases al azar:"
      f" coinciden {iguales} veces")
