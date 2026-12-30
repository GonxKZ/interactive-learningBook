from tarjeta import dibuja, enciende, lee, programa, textura

enciende()
LADO = 1024
numeros = [fila * 10_000 + columna for fila in range(LADO) for columna in range(LADO)]
sale = textura(LADO)
dibuja(programa("trasponer.frag"), sale, a=textura(LADO, numeros))
sale = lee(sale)
print("fila 0:", *(f"{n:.0f}" for n in sale[:4]))
print("fila 1:", *(f"{n:.0f}" for n in sale[LADO : LADO + 4]))
mal = sum(sale[c * LADO + f] != numeros[f * LADO + c] for f in range(LADO) for c in range(LADO))
print("fuera de sitio hay", mal)
