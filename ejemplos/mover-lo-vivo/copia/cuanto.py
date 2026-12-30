# Un programa pide 20 MB en objetos pequeños y en cada momento usa 1 MB. ¿Cuánto se copia, según lo que mida cada mitad?
PEDIDOS, VIVOS = 20.0, 1.0

print("cada mitad   recogidas   MB copiados")
for mitad in (1.5, 2, 3, 6, 11):
    ocupado = copiado = pedido = 0.0
    veces = 0
    while pedido < PEDIDOS:
        cabe = min(mitad - ocupado, PEDIDOS - pedido)
        pedido += cabe
        ocupado += cabe
        if pedido < PEDIDOS:
            veces += 1
            copiado += VIVOS
            ocupado = VIVOS
    print(f"{mitad:>7} MB {veces:>11} {copiado:>13.0f}")
