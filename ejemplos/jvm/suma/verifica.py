"""Comprueba el código de `suma` sin ejecutarlo. En vez de números, lleva la cuenta de los tipos."""
import re, struct, sys
from clase import Clase
from instrucciones import lee

class NoVale(Exception):
    pass

# region: mapa
def mapa(clase, en, largo, primero):
    """Los marcos que el compilador ha dejado escritos en StackMapTable: dónde, y qué tipos hay allí."""
    clase.sitio = en + largo
    clase.trozo(8 * clase.toma(">H")[0])                   # la tabla de excepciones
    atributos = clase.lee_atributos()
    if "StackMapTable" not in atributos:
        return {}
    clase.sitio = atributos["StackMapTable"]
    marcos, lugar, variables = {}, -1, primero
    for _ in range(clase.toma(">H")[0]):
        clase_de_marco = clase.toma(">B")[0]
        if clase_de_marco < 64:                            # las mismas variables y la pila vacía
            distancia = clase_de_marco
        elif 252 <= clase_de_marco < 255:                  # las mismas y alguna más
            distancia = clase.toma(">H")[0]
            variables = variables + [{1: "int"}[clase.toma(">B")[0]] for _ in range(clase_de_marco - 251)]
        lugar += distancia + 1
        marcos[lugar] = (variables, [])
    return marcos
# endregion

def verifica(codigo, variables, cuantas, limite, marcos):
    completa = lambda lista: lista + ["nada"] * (cuantas - len(lista))
    if len(variables) > cuantas:
        raise NoVale("no hay sitio ni para los parámetros")
    variables, pila, en = completa(variables), [], 0

    # region: comprueba
    def mete(tipo):
        if len(pila) == limite:
            raise NoVale(f"{en}: {nombre} no cabe, porque el método pidió una pila de {limite}")
        pila.append(tipo)

    def saca(tipo):
        if not pila:
            raise NoVale(f"{en}: {nombre} saca de una pila vacía")
        if (hay := pila.pop()) != tipo:
            raise NoVale(f"{en}: {nombre} necesita {tipo} y hay {hay}")

    def variable(n, tipo):
        hay = variables[n] if n < cuantas else "nada"
        if hay != tipo:
            raise NoVale(f"{en}: {nombre} necesita {tipo}, y en la variable {n} hay {hay}")

    def llega(a):
        if a not in marcos:
            raise NoVale(f"{en}: {nombre} salta al {a}, y para ese sitio no hay ningún marco escrito")
        escritas, pila_escrita = completa(marcos[a][0]), marcos[a][1]
        caben = len(escritas) == cuantas and all(e in ("nada", v) for e, v in zip(escritas, variables))
        if not caben or pila != pila_escrita:
            raise NoVale(f"al {a} se llega con {variables} y {pila}, y no cabe en lo que está escrito")
        return escritas, list(pila_escrita)
    # endregion

    # region: casos
    while en < len(codigo):
        nombre, datos, siguiente = lee(codigo, en)
        match nombre.split("_"):
            case ["iload", n]:
                variable(int(n), "int"), mete("int")
            case ["aload", n]:
                variable(int(n), "referencia"), mete("referencia")
            case ["istore", n]:
                saca("int")
                if int(n) >= cuantas:
                    raise NoVale(f"{en}: el método no pidió ninguna variable {n}")
                variables[int(n)] = "int"
            case ["bipush"]:
                mete("int")
            case ["pop"]:
                saca(pila[-1] if pila else "algo")
            case ["iadd"]:
                saca("int"), saca("int"), mete("int")
            case ["iinc"]:
                variable(datos[0], "int")
            case ["if", "icmple"]:
                saca("int"), saca("int"), llega(datos[0])
            case ["ireturn"]:
                saca("int")
                if siguiente == len(codigo):
                    return
                if siguiente not in marcos:
                    raise NoVale(f"{siguiente}: a este sitio no se llega desde ninguna parte")
                variables, pila[:] = completa(marcos[siguiente][0]), marcos[siguiente][1]
        if any(en < sitio < siguiente for sitio in marcos):
            raise NoVale(f"{en}: hay un marco escrito para la mitad de esta instrucción")
        en = siguiente
        if en in marcos:
            variables, pila[:] = llega(en)            # desde aquí solo vale lo que pone la nota
    raise NoVale("se acaba el código sin haber vuelto")
    # endregion

def juzga(datos):
    """Por qué no vale el método `suma` de una clase, o `None` si vale."""
    clase = Clase(datos)
    en, largo, cuantas, limite, tipo = clase.codigo("suma")
    primero = ["int"] * tipo.count("I", 0, tipo.index(")"))
    try:
        verifica(datos[en:en + largo], primero, cuantas, limite, mapa(clase, en, largo, primero))
    except NoVale as porque:
        return str(porque)


if __name__ == "__main__":
    porque = juzga(open(sys.argv[1], "rb").read())
    print("vale" if porque is None else f"no vale. {porque}")
