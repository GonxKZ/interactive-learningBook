APUNTA_A = {
    "a": "bc", "b": "d", "c": "de", "d": "b", "e": "",
    "f": "g", "g": "f", "h": "i", "i": "he", "j": "a",
}  # fmt: skip

color = dict.fromkeys(APUNTA_A, "blanco")
grises = ["a", "f"]
color["a"] = color["f"] = "gris"
while grises:
    mirado = grises.pop(0)
    for vecino in APUNTA_A[mirado]:
        if color[vecino] == "blanco":
            color[vecino] = "gris"
            grises.append(vecino)
    color[mirado] = "negro"
    print(f"{mirado}  pendientes: {' '.join(grises)}")
print("blancos:", *[objeto for objeto in APUNTA_A if color[objeto] == "blanco"])

cuenta = {objeto: sum(suyos.count(objeto) for suyos in APUNTA_A.values()) for objeto in APUNTA_A}
cuenta["a"] += 1
cuenta["f"] += 1
print("cuentas:", *[f"{objeto}={cuantas}" for objeto, cuantas in cuenta.items()])
