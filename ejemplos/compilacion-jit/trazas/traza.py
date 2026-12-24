# region: programa
PROGRAMA = [("suma", "total", "i"), ("baja", "i"), ("salta_si", "i", 0), ("acaba",)]
# endregion


# region: interprete
def interpreta(valores, apunta):
    pc = 0
    while True:
        apunta("principio", pc)
        orden, *partes = PROGRAMA[pc]
        apunta("programa", f"orden = PROGRAMA[{pc}]")
        apunta("programa", f"guarda: la orden es «{orden}»")
        pc += 1
        if orden == "suma":
            valores[partes[0]] += valores[partes[1]]
            apunta("valores", f"{partes[0]} = {partes[0]} + {partes[1]}")
        elif orden == "baja":
            valores[partes[0]] -= 1
            apunta("valores", f"{partes[0]} = {partes[0]} - 1")
        elif orden == "salta_si":
            sigue = valores[partes[0]] != 0
            apunta("valores", f"guarda: {partes[0]} {'no ' if sigue else ''}es 0")
            if sigue:
                pc = partes[1]
        else:
            return valores["total"]
# endregion


apuntes = []
interpreta({"total": 0, "i": 4}, lambda clase, que: apuntes.append((clase, que)))

# region: vuelta
principios = [n for n, (clase, _) in enumerate(apuntes) if clase == "principio"]
una_del_interprete = apuntes[principios[0] : principios[1]]
una_del_programa = apuntes[principios[0] : next(n for n in principios[1:] if apuntes[n][1] == 0)]
# endregion

for titulo, trozo, clases in [
    ("Una vuelta del intérprete", una_del_interprete, {"programa", "valores"}),
    ("Una vuelta del programa", una_del_programa, {"programa", "valores"}),
    ("La misma, sin lo que solo depende del programa", una_del_programa, {"valores"}),
]:
    print(titulo)
    print(*(f"    {que}" for clase, que in trozo if clase in clases), "    salta al principio", sep="\n")
