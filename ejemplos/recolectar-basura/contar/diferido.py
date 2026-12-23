# Lo que cuesta llevar las cuentas mientras se recorre una lista de mil canciones y se guarda la más larga.
escrituras = {"todas": 0, "solo las del montón": 0}


# region: copia
def copia(donde):
    """Una referencia se escribe encima de otra: se suma uno a la que entra y se resta uno a la que sale."""
    escrituras["todas"] += 2
    if donde == "montón":
        escrituras["solo las del montón"] += 2
# endregion


# region: recorrido
minutos = [n * 37 % 1009 for n in range(1000)]
mas_larga = 0
for cuanto in minutos:
    copia("variable")  # cancion = lista[i]
    if cuanto > mas_larga:
        mas_larga = cuanto
        copia("montón")  # lista.mas_larga = cancion
# endregion

for que, cuantas in escrituras.items():
    print(f"{que}: {cuantas}")
