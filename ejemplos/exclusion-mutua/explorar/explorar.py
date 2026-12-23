"""Recorre todo lo que puede pasar entre dos hilos con un protocolo."""
import re
import sys
from collections import deque

CON_COLA, SITIOS = "--con-cola" in sys.argv, 4
A_MEDIAS, TOPE = "--a-medias" in sys.argv, 4
VARIABLE = re.compile(r"\w+\[[AB]\]|turno|cerrojo|\b[xy]\b")


# region: traducir
def traducir(texto):
    """Cada paso toca la memoria compartida una vez como mucho."""
    pasos, etiquetas = [("fuera", "", 1, None)], {}
    for linea in texto.splitlines():
        *etiqueta, orden = linea.split(": ")
        aqui = len(pasos)
        etiquetas.update(dict.fromkeys(etiqueta, aqui))
        if orden.startswith("espera "):
            preguntas = orden[7:].split(" o ")
            fin = aqui + len(preguntas)
            for n, pregunta in enumerate(preguntas):
                otra = aqui + (n + 1) % len(preguntas)
                pasos.append(("mira", pregunta, fin, otra))
        elif orden.startswith("si "):
            pregunta, destino = orden[3:].split(" ve a ")
            pasos.append(("mira", pregunta, destino, aqui + 1))
        elif orden.startswith("ve a "):
            pasos.append(("salta", "", orden[5:], None))
        elif orden in ("DENTRO", "VALLA"):
            pasos.append((orden, "", aqui + 1, None))
        elif A_MEDIAS:  # la escritura se parte en dos pasos
            pasos.append(("empieza", orden, aqui + 1, None))
            pasos.append(("pon", orden, aqui + 2, None))
        else:
            pasos.append(("pon", orden, aqui + 1, None))
    pasos[-1] = (*pasos[-1][:2], 0, None)  # el último vuelve fuera
    return [(clase, que, etiquetas.get(si, si), no)
            for clase, que, si, no in pasos]
# endregion


def lecturas(expresion, ve):
    """Cada resultado posible de una expresión, y qué se ha leído."""
    leida = [v for v in VARIABLE.findall(expresion)]
    dudas = [v for v in leida if ve(v) == "?"]
    for duda in range(TOPE + 1) if dudas else [None]:
        def valor(variable):
            return duda if variable in dudas else ve(variable)
        cuenta = VARIABLE.sub(lambda v: repr(valor(v[0])), expresion)
        yield eval(cuenta, {"A": "A", "B": "B"}), [
            (v, valor(v)) for v in leida]


# region: siguientes
def siguientes(situacion, yo):
    """Lo que puede hacer un hilo ahora, y cómo queda todo si lo hace."""
    lineas, colas, memoria = situacion
    clase, que, si, no = pasos[lineas[yo]]
    que = que.replace("yo", "AB"[yo]).replace("otro", "AB"[1 - yo])
    memoria, cola = dict(memoria), colas[yo]

    def ve(variable):  # primero en su propia cola
        return (memoria | dict(cola)).get(variable, INICIO.get(variable, 0))

    if cola:  # la escritura más antigua de la cola llega a la memoria
        (variable, valor), *resto = cola
        yield f"llega a la memoria {variable} = {valor}", poner(
            situacion, yo, lineas[yo], resto, memoria | {variable: valor})
        if clase == "VALLA" or "cambia" in que:
            return  # y hasta que no salgan todas no hay otra cosa
    if clase == "empieza":
        variable, _ = que.split(" = ")
        yield f"empieza a escribir {variable}", poner(
            situacion, yo, si, cola, memoria | {variable: "?"})
    elif clase == "pon":
        variable, cuenta = que.split(" = ")
        for valor, leido in lecturas(cuenta, ve):
            if not CON_COLA:
                yield dice(variable, valor, leido), poner(
                    situacion, yo, si, cola, memoria | {variable: valor})
            elif len(cola) < SITIOS:
                yield f"{variable} = {valor}, en su cola", poner(
                    situacion, yo, si, [*cola, (variable, valor)], memoria)
    elif clase == "mira":
        _, cambia, pregunta = que.rpartition("cambia ")
        for acierta, leido in lecturas(pregunta, ve):
            queda = memoria | ({leido[0][0]: 1} if cambia else {})
            yield "lee {} y vale {}".format(*leido[0]), poner(
                situacion, yo, si if acierta else no, cola, queda)
    else:
        yield clase, poner(situacion, yo, si, cola, memoria)
# endregion


def dice(variable, valor, leido):
    ajenas = [f", porque {v} vale {n}" for v, n in leido
              if v[-2:] != variable[-2:]]
    return f"{variable} = {valor}" + "".join(ajenas)


def poner(situacion, yo, linea, cola, memoria):
    lineas, colas = list(situacion[0]), list(situacion[1])
    lineas[yo], colas[yo] = linea, tuple(cola)
    return tuple(lineas), tuple(colas), tuple(sorted(
        (v, x) for v, x in memoria.items() if x != INICIO.get(v, 0)))


# region: recorrer
def recorrer(inicial):
    """Todas las situaciones, y por dónde se llega antes a cada una."""
    viene_de, salidas, pendientes = {inicial: None}, {}, deque([inicial])
    while pendientes:
        esta = pendientes.popleft()
        salidas[esta] = [(yo, que, nueva) for yo in (0, 1)
                         for que, nueva in siguientes(esta, yo)]
        for yo, que, nueva in salidas[esta]:
            if nueva not in viene_de and cabe(nueva):
                viene_de[nueva] = (esta, yo, que)
                pendientes.append(nueva)
    return viene_de, salidas
# endregion


def cabe(situacion):
    """Los números de la panadería no tienen fin: se mira hasta TOPE."""
    return all(valor in ("?", "A", "B") or valor <= TOPE
               for _, valor in situacion[2])


def donde(situacion, yo):
    return pasos[situacion[0][yo]][0]


def pide(situacion, yo):
    return donde(situacion, yo) not in ("fuera", "DENTRO")


def camino(viene_de, esta):
    dados = []
    while viene_de[esta]:
        esta, yo, que = viene_de[esta]
        if que not in ("fuera", "salta"):
            dados.append(f"  {'AB'[yo]}  {que}")
    return reversed(dados)


# region: llegan
def llegan(salidas, metas, hilos=(0, 1)):
    """Las situaciones desde las que se puede llegar a alguna meta."""
    buenas, nuevas = set(metas), metas
    while nuevas:
        nuevas = {esta for esta in salidas if esta not in buenas
                  and any(yo in hilos and nueva in buenas
                          for yo, _, nueva in salidas[esta])}
        buenas |= nuevas
    return buenas
# endregion


def sin_fin(salidas, grupo):
    """¿Pueden los dos hilos dar pasos para siempre sin salir del grupo?"""
    dentro = {esta: [(yo, n) for yo, _, n in salidas[esta] if n in grupo]
              for esta in grupo}
    llega = {}
    for esta in grupo:
        vistas, pendientes = set(), [esta]
        while pendientes:
            for _, nueva in dentro[pendientes.pop()]:
                if nueva not in vistas:
                    vistas.add(nueva)
                    pendientes.append(nueva)
        llega[esta] = vistas
    for esta in grupo:
        vuelta = {otra for otra in llega[esta] if esta in llega[otra]}
        if len({yo for otra in vuelta for yo, nueva in dentro[otra]
                if nueva in vuelta}) == 2:
            return True
    return False


def se_cuela(salidas, yo):
    """Veces que puede entrar el otro desde que este ha dado un paso."""
    primero = 1 if pasos[1][0] == "pon" else None
    grupo = {esta for esta in salidas
             if pide(esta, yo) and esta[0][yo] != primero}
    veces, cambia = dict.fromkeys(grupo, 0), True
    while cambia and max(veces.values()) < 10:
        cambia = False
        for esta in grupo:
            for quien, _, nueva in salidas[esta]:
                entra = quien != yo and donde(nueva, quien) == "DENTRO"
                if nueva in grupo and veces[nueva] + entra > veces[esta]:
                    veces[esta], cambia = veces[nueva] + entra, True
    return "sin tope" if cambia else str(max(veces.values()))


def di(que, respuesta):
    if isinstance(respuesta, bool):
        respuesta = "puede pasar" if respuesta else "nunca"
    print(f"  {que:36} {respuesta}")


INICIO = {"turno": "A"}
pasos = traducir(open(sys.argv[1]).read())
viene_de, salidas = recorrer(((0, 0), ((), ()), ()))
cortado = any(nueva not in salidas
              for esta in salidas for _, _, nueva in salidas[esta])
print(f"{sys.argv[1]}: {len(salidas)} situaciones"
      + (f", con números hasta {TOPE}" if cortado else ""))

con_uno = [{esta for esta in salidas if donde(esta, yo) == "DENTRO"}
           for yo in (0, 1)]
juntos = con_uno[0] & con_uno[1]
atasco = salidas.keys() - llegan(salidas, con_uno[0] | con_uno[1])
for que, malas in (("los dos dentro", juntos),
                   ("los dos esperando para siempre", atasco)):
    di(que, bool(malas))
    if malas:  # y se acaba aquí, con el camino más corto
        print(*camino(viene_de, next(e for e in viene_de if e in malas)),
              sep="\n")
        sys.exit()
    if cortado or CON_COLA:
        sys.exit()

libres = [llegan(salidas, con_uno[yo], (yo,)) for yo in (0, 1)]
piden = [{esta for esta in salidas if pide(esta, yo)} for yo in (0, 1)]
di("uno que no quiere entrar estorba",
   any(esta not in libres[yo] for yo in (0, 1) for esta in piden[yo]
       if donde(esta, 1 - yo) == "fuera"))
di("vueltas sin que entre nadie", sin_fin(salidas, piden[0] & piden[1]))
di("uno pide y no entra jamás",
   any(sin_fin(salidas, grupo) for grupo in piden))
di("veces que se puede colar el otro",
   max(se_cuela(salidas, yo) for yo in (0, 1)))
