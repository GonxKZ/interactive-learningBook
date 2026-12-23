"""Las mismas funciones, llamadas de cerca y a través de bytes."""

import pickle


# region: funciones
def ordena(lista):
    lista.sort()


def son_la_misma(una, otra):
    return una is otra


def guarda(lista, almacen=[]):
    almacen.append(lista)
    return almacen[0]
# endregion


# region: lejos
def lejos(funcion):
    """Un cabo. Todo lo que entra y lo que sale se copia en bytes."""
    def cabo(*argumentos):
        ida = pickle.dumps(argumentos)
        vuelta = pickle.dumps(funcion(*pickle.loads(ida)))
        return pickle.loads(vuelta)
    return cabo
# endregion


# region: usuario
def usuario(ordena, son_la_misma, guarda):
    butacas = [12, 3, 7]
    ordena(butacas)
    print("  después de ordenar:", butacas)
    guardada = guarda(butacas)
    print("  ¿la guardada es la mía?", son_la_misma(butacas, guardada))
    butacas.append(20)
    print("  yo tengo", butacas, "y se guardó", guardada)
# endregion


print("de cerca")
usuario(ordena, son_la_misma, guarda)
print("de lejos")
guarda.__defaults__[0].clear()
usuario(lejos(ordena), lejos(son_la_misma), lejos(guarda))
