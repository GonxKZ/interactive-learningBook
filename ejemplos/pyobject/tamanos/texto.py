import sys

for final in "a", "ñ", "€", "😀":
    texto = "a" * 99 + final
    print(final, len(texto), "caracteres,", sys.getsizeof(texto), "bytes")
