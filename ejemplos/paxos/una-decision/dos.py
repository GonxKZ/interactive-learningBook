"""Ana quiere el rojo y Bea el azul. Cinco aceptadores, dos números."""

from aceptador import Aceptador, que_propone

grupo = {letra: Aceptador() for letra in "ABCDE"}


def pregunta(quien, que, *datos, a):
    """Entrega un mensaje a unos cuantos. A los demás no les llega."""
    print(f"{quien}: {que} {' '.join(map(str, datos))}")
    contestan = []
    for letra in a:
        uno = grupo[letra]
        contesta = getattr(uno, que)(*datos)
        print(f"   {letra} {'se calla' if not contesta else contesta[0]:9}"
              f" prometido {uno.prometido}, aceptada {uno.aceptada}")
        if contesta:
            contestan.append(contesta)
    return contestan


# region: historia
promesas = pregunta("Ana", "prepara", 1, a="ABC")
rojo = que_propone([aceptada for _, _, aceptada in promesas], "rojo")
pregunta("Ana", "acepta", 1, rojo, a="C")

promesas = pregunta("Bea", "prepara", 2, a="CDE")
valor = que_propone([aceptada for _, _, aceptada in promesas], "azul")
pregunta("Bea", "acepta", 2, valor, a="CDE")

print("Llegan los mensajes de Ana que faltaban")
pregunta("Ana", "acepta", 1, rojo, a="ABDE")
# endregion
