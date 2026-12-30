"""Las transacciones que se prueban, y los datos con los que empiezan."""


# region: medicos
def libra(quien, companera):
    def programa():
        yo = yield "lee", quien
        ella = yield "lee", companera
        if yo == ella == "de guardia":
            yield "escribe", quien, "libre"
    return programa


GUARDIA = {"alba": "de guardia", "bruno": "de guardia"}
MEDICOS = [libra("alba", "bruno"), libra("bruno", "alba")]
# endregion


# region: banco
def traspaso():
    ana = yield "lee", "ana"
    yield "escribe", "ana", ana - 100
    luis = yield "lee", "luis"
    yield "escribe", "luis", luis + 100


def intereses():
    for cuenta in "ana", "luis":
        saldo = yield "lee", cuenta
        yield "escribe", cuenta, saldo + saldo // 10


SALDOS = {"ana": 1000, "luis": 1000}
BANCO = [traspaso, intereses]
# endregion


def lee_en_orden(*claves):
    def programa():
        for clave in claves:
            yield "lee", clave
    return programa


def pone(**valores):
    def programa():
        for clave, valor in valores.items():
            yield "escribe", clave, valor
    return programa


def suma(clave, cuanto):
    def programa():
        valor = yield "lee", clave
        yield "escribe", clave, valor + cuanto
    return programa


def se_arrepiente():
    yield "escribe", "ana", 700
    yield ("aborta",)


def busca_dos_veces():
    yield "busca", "tarea/*"
    yield "busca", "tarea/*"


# region: tareas
def apunta_tarea(nombre):
    """Una hora más, si la persona no pasa de ocho."""
    def programa():
        tareas = yield "busca", "tarea/*"
        if sum(tareas.values()) <= 7:
            yield "escribe", f"tarea/{nombre}", 1
    return programa
# endregion


CUENTAS = {"ana": 100, "luis": 100}
TAREAS = {"tarea/compra": 4, "tarea/plancha": 3}
NUEVA = {"tarea/perro": 1}
# region: anomalias
ANOMALIAS = {
    "escritura sucia": (CUENTAS, [pone(ana=600, luis=600),
                                  pone(ana=900, luis=900)]),
    "lectura sucia": (CUENTAS, [se_arrepiente, lee_en_orden("ana")]),
    "lectura no repetible": (CUENTAS, [lee_en_orden("ana", "ana"),
                                       pone(ana=50)]),
    "actualización perdida": (CUENTAS, [suma("ana", 30),
                                        suma("ana", 20)]),
    "sesgo de lectura": (CUENTAS, [lee_en_orden("ana", "luis"),
                                   pone(ana=50, luis=150)]),
    "fantasma": (TAREAS, [busca_dos_veces, pone(**NUEVA)]),
    "sesgo de escritura": (GUARDIA, MEDICOS),
    "sesgo con filas nuevas": (TAREAS, [apunta_tarea("perro"),
                                        apunta_tarea("gato")]),
}
# endregion
