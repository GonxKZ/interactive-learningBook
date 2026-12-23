"""Mandar un mensaje, a la manera de Smalltalk. El método se busca en la clase del que lo recibe y de ahí hacia arriba."""

# region: clases
OBJECT = {"nombre": "Object", "padre": None, "metodos": {}}
VEHICULO = {
    "nombre": "Vehiculo", "padre": OBJECT, "metodos": {
        "tarifa": lambda yo: 2,
        "recibo": lambda yo: f"son {manda(yo, 'tarifa')} euros",
    },
}
CAMION = {
    "nombre": "Camion", "padre": VEHICULO, "metodos": {
        "tarifa": lambda yo: 9,
    },
}
# endregion

# region: manda
def manda(receptor, mensaje):
    clase = receptor["clase"]
    while clase is not None:
        print(f"  {mensaje}: miro en {clase['nombre']}")
        if mensaje in clase["metodos"]:
            return clase["metodos"][mensaje](receptor)
        clase = clase["padre"]
    return f"no entiendo «{mensaje}»"
# endregion

un_camion = {"clase": CAMION}
for mensaje in ("tarifa", "recibo", "vuela"):
    print("un camión recibe", mensaje)
    print("  →", manda(un_camion, mensaje))
