"""Un interbloqueo que no existe, visto por quien pregunta a destiempo."""

# region: pasos
PASOS = (
    ("ana pide la impresora a bea", {"ana": "bea"}),
    ("pregunta a ana", "ana"),
    ("bea se la da", {"ana": None}),
    ("bea pide el escáner a ana", {"bea": "ana"}),
    ("pregunta a bea", "bea"),
)
# endregion

espera, dicho = {"ana": None, "bea": None}, {}


def circulo(quien):
    return quien["ana"] == "bea" and quien["bea"] == "ana"


for que, efecto in PASOS:
    if isinstance(efecto, dict):
        espera |= efecto
        nota = "hay interbloqueo" if circulo(espera) else ""
    else:
        dicho[efecto] = espera[efecto]
        nota = f"dice que espera a {espera[efecto]}"
    print(f"{que:28} {nota}".rstrip())
print("con lo que le han dicho, círculo:", "sí" if circulo(dicho) else "no")
print("de verdad, círculo:", "sí" if circulo(espera) else "no")
