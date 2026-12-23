"""Un motor lógico diminuto. Uso: python3 motor.py programa.pl 'pregunta' [--traza] [--una] [--tope]"""
import re
import sys

# region: leer
def leer(texto):
    """Un programa es una lista de cláusulas, y cada cláusula, la cabeza seguida de su cuerpo.

    Un término es una tupla con su nombre delante. Una variable es un texto que empieza por mayúscula.
    """
    fichas = re.findall(r":-|[A-Za-zÁÉÍÓÚáéíóúñ_0-9]+|[()\[\]|,.]", re.sub(r"%.*", "", texto))
    clausulas = []

    def termino():
        ficha = fichas.pop(0)
        if ficha == "[":
            return lista()
        if ficha[0].isupper():
            return ficha
        partes = [ficha]
        if fichas and fichas[0] == "(":
            while fichas.pop(0) != ")":
                partes.append(termino())
        return tuple(partes)

    def lista():
        if fichas[0] == "]":
            fichas.pop(0)
            return ("[]",)
        primero = termino()
        signo = fichas.pop(0)
        if signo == "|":
            resto = termino()
            fichas.pop(0)
        else:
            resto = lista() if signo == "," else ("[]",)
        return (".", primero, resto)

    while fichas:
        clausula = [termino()]
        while fichas.pop(0) != ".":
            clausula.append(termino())
        clausulas.append(clausula)
    return clausulas
# endregion

# region: unifica
def valor(t, s):
    while isinstance(t, str) and t in s:
        t = s[t]
    return t

def unifica(a, b, s):
    """La sustitución que hace iguales `a` y `b`, o None si no hay ninguna."""
    a, b = valor(a, s), valor(b, s)
    if a == b:
        return s
    if isinstance(a, str):
        return {**s, a: b}
    if isinstance(b, str):
        return {**s, b: a}
    if a[0] != b[0] or len(a) != len(b):
        return None
    for x, y in zip(a[1:], b[1:]):
        s = unifica(x, y, s)
        if s is None:
            return None
    return s
# endregion

def escribe(t, s):
    t = valor(t, s)
    if isinstance(t, str):
        return t
    if t[0] == "." and len(t) == 3:
        partes = []
        while not isinstance(t, str) and t[0] == ".":
            partes.append(escribe(t[1], s))
            t = valor(t[2], s)
        cola = "" if t == ("[]",) else "|" + escribe(t, s)
        return "[" + ", ".join(partes) + cola + "]"
    return t[0] + ("(" + ", ".join(escribe(x, s) for x in t[1:]) + ")" if t[1:] else "")

# region: resuelve
def resuelve(pregunta, programa, cuenta):
    pendientes = [(pregunta, {})]
    while pendientes:
        objetivos, s = pendientes.pop()
        if not objetivos:
            yield s
            continue
        primero, *resto = objetivos
        cuenta.paso(objetivos, s)
        alternativas = []
        for clausula in programa:
            cabeza, *cuerpo = estrena(clausula, cuenta.pasos)
            nueva = unifica(primero, cabeza, s)
            if nueva is not None:
                alternativas.append((cuerpo + resto, nueva))
        pendientes.extend(reversed(alternativas))
        cuenta.esperan(len(pendientes) - 1)
# endregion

def con_numero(t, n):
    return f"{t}_{n}" if isinstance(t, str) else (t[0], *(con_numero(x, n) for x in t[1:]))

def estrena(clausula, n):
    """Las variables de una cláusula son suyas, así que en cada uso llevan otro número."""
    return [con_numero(t, n) for t in clausula]

class Cuenta:
    def __init__(self, traza, tope):
        self.pasos = self.maximo = 0
        self.traza, self.tope = traza, tope

    def paso(self, objetivos, s):
        if self.pasos == self.tope:
            sys.exit(f"parado en el paso {self.tope}, con {len(objetivos)} objetivos por resolver")
        self.pasos += 1
        if self.traza:
            print(f"{self.pasos:3}  " + ", ".join(escribe(o, s) for o in objetivos))

    def esperan(self, cuantas):
        self.maximo = max(self.maximo, cuantas)

def pregunta(programa, texto, traza, una, tope):
    _, *objetivos = leer(f"pregunta :- {texto}.")[0]
    nombres = dict.fromkeys(re.findall(r"\b[A-Z]\w*", texto))
    cuenta = Cuenta(traza, tope)
    for s in resuelve(objetivos, programa, cuenta):
        print("  ".join(f"{n} = {escribe(n, s)}" for n in nombres) or "sí")
        if una:
            break
    print(f"({cuenta.pasos} pasos, y hasta {max(cuenta.maximo, 0)} alternativas esperando)")

if __name__ == "__main__":
    archivo, texto, *opciones = sys.argv[1:]
    with open(archivo) as programa:
        pregunta(leer(programa.read()), texto, "--traza" in opciones, "--una" in opciones,
                 1000 if "--tope" in opciones else None)
