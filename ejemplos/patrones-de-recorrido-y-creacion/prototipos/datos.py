"""Los monstruos están en un archivo, y unos se apoyan en otros."""
import json

# region: datos
BICHOS = json.loads("""{
  "duende": {"vida": 20, "resiste": ["frío", "veneno"], "teme": ["fuego"]},
  "duende mago": {"prototipo": "duende", "hechizos": ["bola de fuego"]},
  "duende arquero": {"prototipo": "duende", "armas": ["arco corto"]},
  "duende jefe": {"prototipo": "duende arquero", "vida": 60}
}""")
# endregion


# region: busca
def busca(bicho, dato):
    """Si no lo tiene él, se le pregunta a su prototipo."""
    while bicho is not None:
        ficha = BICHOS[bicho]
        if dato in ficha:
            return ficha[dato]
        bicho = ficha.get("prototipo")
    return None
# endregion


def escribe():
    for bicho in BICHOS:
        print(f"{bicho:15} vida {busca(bicho, 'vida')}, "
              f"teme {busca(bicho, 'teme')[0]}, armas {busca(bicho, 'armas')}")


escribe()
print("se cambia la vida del duende a 25")
BICHOS["duende"]["vida"] = 25
escribe()
