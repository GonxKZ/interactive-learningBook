def fichas(texto):
    i = 0
    while i < len(texto):
        if texto[i].isspace():
            i += 1
            continue
        desde = i
        i += 1
        if texto[desde].isalnum():
            while i < len(texto) and texto[i].isalnum():
                i += 1
        yield texto[desde:i]


lector = fichas("sea total = 12 + iva;")
print(next(lector), next(lector))
marco = lector.gi_frame
print("parado en la línea", marco.f_lineno, "con", {n: v for n, v in marco.f_locals.items() if n != "texto"})
