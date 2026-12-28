from tarjeta import dibuja, enciende, lee, programa, textura

enciende()
# region: suma
LADO = 1024  # 1024 por 1024 puntos, un millón largo de números
a = textura(LADO, (i % 1000 for i in range(LADO * LADO)))
b = textura(LADO, (1000 for _ in range(LADO * LADO)))
c = textura(LADO)

dibuja(programa("suma.frag"), c, a=a, b=b)
# endregion
numeros = lee(c)
print("los cinco primeros puntos:", *(f"{n:.0f}" for n in numeros[:5]))
print("puntos que no valen lo que deben:", sum(n != i % 1000 + 1000 for i, n in enumerate(numeros)))
