from tarjeta import dibuja, enciende, lee, programa, textura

enciende()
LADO = 1024
numeros = [i % 8 for i in range(LADO * LADO)]
# region: reduce
lista = textura(LADO, numeros)
suma_de_cuatro = programa("de-cuatro.frag")
veces = 0
while lista[1] > 1:
    mitad = textura(lista[1] // 2)
    dibuja(suma_de_cuatro, mitad, antes=lista)
    lista = mitad
    veces += 1
# endregion
print(f"{veces} dibujos, y queda un punto que vale {lee(lista)[0]:.0f}")
print("en la CPU:", sum(numeros))
