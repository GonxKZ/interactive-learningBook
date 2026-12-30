"""Ejecuta un método de un archivo .class y enseña la pila después de cada instrucción."""
import sys
from clase import Clase
from instrucciones import lee

# region: ejecuta
def ejecuta(codigo, variables):
    pila, en = [], 0
    while True:
        nombre, datos, siguiente = lee(codigo, en)
        match nombre.split("_"):
            case ["iload" | "aload", n]:
                pila.append(variables[int(n)])
            case ["istore", n]:
                variables[int(n)] = pila.pop()
            case ["bipush"]:
                pila.append(datos[0])
            case ["pop"]:
                pila.pop()
            case ["iadd"]:
                pila.append(pila.pop() + pila.pop())
            case ["iinc"]:
                variables[datos[0]] += datos[1]
            case ["if", "icmple"]:
                derecha, izquierda = pila.pop(), pila.pop()
                if izquierda <= derecha:
                    siguiente = datos[0]
            case ["ireturn"]:
                escribe(en, nombre, datos, variables, pila)
                return pila.pop()
        escribe(en, nombre, datos, variables, pila)
        en = siguiente
# endregion

def escribe(en, nombre, datos, variables, pila):
    vistas = " ".join("-" if v is None else str(v) for v in variables)
    print(f"{en:4}  {nombre + ' ' + ', '.join(map(str, datos)):16} {vistas:12} {' '.join(map(str, pila))}".rstrip())

clase = Clase(open(sys.argv[1], "rb").read())
en, largo, cuantas, _, _ = clase.codigo("suma")
argumentos = [int(a) for a in sys.argv[2:]]
print("  en  instrucción      variables    pila")
print("devuelve", ejecuta(clase.datos[en:en + largo], argumentos + [None] * (cuantas - len(argumentos))))
