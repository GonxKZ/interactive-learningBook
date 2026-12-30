# Quitar el segundo nodo de una lista de tres: primero.sig = primero.sig.sig
def quita(antes_resta):
    apunta_a = {"primero": "segundo", "segundo": "tercero", "tercero": None}
    cuenta = dict.fromkeys(apunta_a, 1)
    escrituras = []

    def suma(nodo):
        escrituras.append(f"{nodo} +1")
        cuenta[nodo] += 1

    def resta(nodo):
        escrituras.append(f"{nodo} -1")
        cuenta[nodo] -= 1
        if cuenta[nodo] == 0:
            escrituras.append(f"se va {nodo}")
            if apunta_a[nodo] is not None:
                resta(apunta_a[nodo])

    viejo, nuevo = "segundo", "tercero"
    for paso in [resta, suma] if antes_resta else [suma, resta]:
        paso(viejo if paso is resta else nuevo)
    return ", ".join(escrituras)


print("sumando antes: ", quita(antes_resta=False))
print("restando antes:", quita(antes_resta=True))
