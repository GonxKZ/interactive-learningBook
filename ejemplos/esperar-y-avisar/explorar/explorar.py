"""Recorre todo lo que puede pasar con unos hilos que se esperan.

Las variables van arriba. Las que empiezan por «mi_» son de cada hilo.
Con «hoare» detrás del archivo, quien avisa cede el sitio al avisado.
Con «espurios», un hilo dormido puede despertarse sin que lo avisen.
Con «turnos», mira si alguno puede quedarse sin su turno para siempre.
"""
import re
import sys
import textwrap
from collections import deque

LIBRE = -1


def traducir(texto):
    """Del texto con sangrías a una lista de pasos con saltos."""
    variables, hilos, programas, pila = {}, [], [], []

    def cierra(sangria):
        while pila and pila[-1][0] >= sangria:
            _, desde, vuelve = pila.pop()
            if vuelve:
                pasos.append(("salta", desde))
            pasos[desde] = (*pasos[desde], len(pasos))

    for linea in texto.splitlines():
        linea = linea.split("#")[0].rstrip()
        orden = linea.strip()
        sangria = len(linea) - len(orden)
        if not orden:
            continue
        if hilo := re.fullmatch(r"(\d) hilos? (\w+), (.*):", orden):
            if hilos:
                cierra(1)
            pasos = []
            cuantos, nombre, veces = hilo.groups()
            programas.append((pasos, veces == "en bucle"))
            for uno in range(1, int(cuantos) + 1):
                hilos.append((f"{nombre} {uno}" if cuantos != "1"
                              else nombre, len(programas) - 1))
        elif not hilos:
            nombre, _, valor = orden.partition(" = ")
            variables[nombre] = int(valor)
        else:
            cierra(sangria)
            clase, _, resto = orden.partition(" ")
            if clase in ("si", "mientras"):
                pregunta, _, dentro = resto.partition(":")
                pila.append((sangria, len(pasos), clase == "mientras"))
                pasos.append(("si", pregunta))
                if dentro.strip():
                    pasos.append(("haz", dentro.strip()))
            else:
                pasos.append(("haz", orden))
    cierra(1)
    return variables, hilos, programas


# region: un-paso
def un_paso(estado, yo):
    """Lo que puede hacer un hilo ahora: qué cuenta y cómo queda todo."""
    valores, duenno, sitios, duermen, ceden = estado
    pasos, en_bucle = programas[hilos[yo][1]]
    sitio, donde = sitios[yo], duermen[yo]
    if yo in ceden:
        return
    if donde == "despierto":  # le han avisado y quiere el cerrojo
        if duenno == LIBRE:
            yield "se despierta y coge m", estado_con(
                estado, yo, sitio + 1, duenno=yo, donde=None)
        return
    if donde:
        if espurios:
            yield "se despierta sin aviso", estado_con(
                estado, yo, sitio, donde="despierto")
        return
    if sitio == len(pasos):
        if en_bucle:
            yield "", estado_con(estado, yo, 0)
        return
    clase, que, *salto = pasos[sitio]
    if clase == "salta":
        yield "", estado_con(estado, yo, que)
    elif clase == "si":
        va = calcula(que, valores, yo)
        yield (f"¿{que}? {'sí' if va else 'no'}",
               estado_con(estado, yo, sitio + 1 if va else salto[0]))
    elif que == "coge m":
        if duenno == LIBRE:
            yield que, estado_con(estado, yo, sitio + 1, duenno=yo)
    elif que == "suelta m":
        yield que, suelta(estado_con(estado, yo, sitio + 1))
    elif que.startswith("espera "):  # suelta m y se duerme, a la vez
        yield "se duerme", suelta(
            estado_con(estado, yo, sitio, donde=que.split()[1]))
    elif que.startswith("duerme "):  # se duerme, sin cerrojo ninguno
        yield "se duerme", estado_con(estado, yo, sitio + 1,
                                      donde=que.split()[1])
    elif que.startswith("avisa "):
        yield from avisa(estado, yo, que.split())
    elif que.startswith("baja "):  # la P de Dijkstra
        cual = que.split()[1]
        if valores[cual] > 0:
            yield que, estado_con(estado, yo, sitio + 1,
                                  (cual, valores[cual] - 1))
    elif que.startswith("sube "):  # la V
        cual = que.split()[1]
        yield que, estado_con(estado, yo, sitio + 1,
                              (cual, valores[cual] + 1))
    elif que.startswith("exige "):
        va = calcula(que[6:], valores, yo)
        yield (que if va else f"{que}, y no se cumple",
               estado_con(estado, yo, sitio + 1) if va else estado)
    elif " = " in que:
        nombre, cuenta = que.split(" = ", 1)
        nuevo = (nombre, calcula(cuenta, valores, yo))
        yield f"{nombre} pasa a {nuevo[1]}", estado_con(
            estado, yo, sitio + 1, nuevo)
    else:
        yield que, estado_con(estado, yo, sitio + 1)
# endregion


class Valores(dict):
    """Un diccionario que no cambia y se puede comparar."""
    def __hash__(self):
        return hash(tuple(sorted(self.items())))


def calcula(cuenta, valores, yo):
    mios = {n.split("@")[0]: v for n, v in valores.items()
            if n.endswith(f"@{yo}")}
    return eval(cuenta.replace(" y ", " and ").replace(" o ", " or "),
                {}, {**valores, **mios})


def estado_con(estado, yo, sitio, cambio=None, duenno=None, donde=""):
    valores, antes, sitios, duermen, ceden = estado
    if cambio:
        nombre, valor = cambio
        if nombre.startswith("mi_"):
            nombre = f"{nombre}@{yo}"
        valores = Valores({**valores, nombre: valor})
    sitios = (*sitios[:yo], sitio, *sitios[yo + 1:])
    if donde != "":
        duermen = (*duermen[:yo], donde, *duermen[yo + 1:])
    return (valores, antes if duenno is None else duenno, sitios,
            duermen, ceden)


def suelta(estado):
    """Con la regla de Hoare, m vuelve a quien se lo cedió al avisar."""
    valores, _, sitios, duermen, ceden = estado
    if ceden:
        return valores, ceden[-1], sitios, duermen, ceden[:-1]
    return valores, LIBRE, sitios, duermen, ceden


def avisa(estado, yo, orden):
    todos, donde = "todos" in orden, orden[-1]
    esperan = [h for h, d in enumerate(estado[3]) if d == donde]
    sigue = estado_con(estado, yo, estado[2][yo] + 1)
    if not esperan:
        yield "avisa, y no hay nadie", sigue
    elif todos:
        for otro in esperan:
            sigue = estado_con(sigue, otro, sigue[2][otro],
                               donde=despierto(sigue, otro))
        yield "avisa a todos", sigue
    else:
        for otro in esperan:
            if hoare:
                nuevo = estado_con(sigue, otro, sigue[2][otro] + 1,
                                   duenno=otro, donde=None)
                nuevo = (*nuevo[:4], (*nuevo[4], yo))
            else:
                nuevo = estado_con(sigue, otro, sigue[2][otro],
                                   donde=despierto(sigue, otro))
            yield f"avisa a {hilos[otro][0]}", nuevo


def despierto(estado, otro):
    """Si se durmió con «espera», aún tiene que volver a coger m."""
    paso = programas[hilos[otro][1]][0][estado[2][otro]:][:1]
    return ("despierto" if paso == [("haz", f"espera {estado[3][otro]}")]
            else None)


def recorrer(inicial):
    viene_de, salidas, pendientes = {inicial: None}, {}, deque([inicial])
    while pendientes:
        esta = pendientes.popleft()
        salidas[esta] = [(yo, que, nuevo) for yo in range(len(hilos))
                         for que, nuevo in un_paso(esta, yo)]
        for yo, que, nuevo in salidas[esta]:
            if nuevo not in viene_de:
                viene_de[nuevo] = (esta, yo, que)
                pendientes.append(nuevo)
    return viene_de, salidas


def camino(viene_de, esta, ultimo=()):
    dados = list(ultimo)
    while viene_de[esta]:
        esta, yo, que = viene_de[esta]
        dados.append((yo, que))
    lineas = []
    for yo, que in reversed([d for d in dados if d[1]]):
        if lineas and lineas[-1][0] == yo:
            lineas[-1][1].append(que)
        else:
            lineas.append((yo, [que]))
    for yo, cosas in lineas:
        print(textwrap.fill(", ".join(cosas), 76,
                            initial_indent=f"  {hilos[yo][0]:{ancho}}  ",
                            subsequent_indent=" " * (ancho + 4)))


# region: final
def parados(estado, sale):
    """Nadie puede dar un paso y alguno no ha terminado."""
    return not sale and any(
        sitio < len(programas[hilos[yo][1]][0]) or estado[3][yo]
        for yo, sitio in enumerate(estado[2]))
# endregion


def nudos(estados):
    """Los grupos de situaciones de las que se puede volver a salir."""
    orden, bajo, encima, pila, grupos = {}, {}, set(), [], []
    for raiz in estados:
        if raiz in orden:
            continue
        orden[raiz] = bajo[raiz] = len(orden)
        pila.append(raiz)
        encima.add(raiz)
        vamos = [(raiz, iter(salidas[raiz]))]
        while vamos:
            esta, quedan = vamos[-1]
            for _, _, nuevo in quedan:
                if nuevo not in estados:
                    continue
                if nuevo not in orden:
                    orden[nuevo] = bajo[nuevo] = len(orden)
                    pila.append(nuevo)
                    encima.add(nuevo)
                    vamos.append((nuevo, iter(salidas[nuevo])))
                    break
                if nuevo in encima:
                    bajo[esta] = min(bajo[esta], orden[nuevo])
            else:
                vamos.pop()
                if vamos:
                    padre = vamos[-1][0]
                    bajo[padre] = min(bajo[padre], bajo[esta])
                if bajo[esta] == orden[esta]:
                    lugar = pila.index(esta)
                    grupos.append(set(pila[lugar:]))
                    encima.difference_update(grupos[-1])
                    del pila[lugar:]
    return grupos


# region: sin-turno
def sin_turno(fuera, estados):
    """¿Pueden seguir los demás para siempre sin que él dé una vuelta?

    Nadie se queda parado si puede dar un paso una y otra vez.
    """
    for grupo in nudos(estados):
        mueven = {yo for esta in grupo for yo, _, nuevo in salidas[esta]
                  if nuevo in grupo and not (yo == fuera and
                                             acaba(esta, yo))}
        pueden = {yo for esta in grupo for yo, *_ in salidas[esta]}
        if not mueven:
            continue
        if pueden <= mueven:
            return True
        quietos_ = pueden - mueven
        quedan = {esta for esta in grupo if not quietos_ &
                  {yo for yo, *_ in salidas[esta]}}
        if sin_turno(fuera, quedan):
            return True
    return False
# endregion


def acaba(estado, yo):
    return estado[2][yo] == len(programas[hilos[yo][1]][0])


def donde_para(estado):
    for (nombre, cual), sitio in zip(hilos, estado[2]):
        if sitio < len(programas[cual][0]):
            yield f"{nombre}: {programas[cual][0][sitio][1]}"


archivo, *reglas = sys.argv[1:]
hoare, espurios = "hoare" in reglas, "espurios" in reglas
variables, hilos, programas = traducir(open(archivo).read())
ancho = max(len(nombre) for nombre, _ in hilos)
valores = {}
for nombre, valor in variables.items():
    if nombre.startswith("mi_"):
        for yo in range(len(hilos)):
            valores[f"{nombre}@{yo}"] = valor
    else:
        valores[nombre] = valor
inicial = (Valores(valores), LIBRE, (0,) * len(hilos),
           (None,) * len(hilos), ())
viene_de, salidas = recorrer(inicial)


def dice(que, pasa):
    print(f"  {que:28}  {'puede pasar' if pasa else 'nunca'}")


print(f"{' '.join([archivo, *reglas])}: {len(salidas)} "
      f"situaci{'ón' if len(salidas) == 1 else 'ones'}")
if "exige" in open(archivo).read():
    mal = next(((esta, yo, que) for esta in viene_de
                for yo, que, _ in salidas[esta]
                if que.endswith("no se cumple")), None)
    dice("no se cumple lo que se exige", mal)
    if mal:
        camino(viene_de, mal[0], [mal[1:]])
quietos = next((e for e in viene_de if parados(e, salidas[e])), None)
dice("todos parados para siempre", quietos)
if quietos:
    camino(viene_de, quietos)
    print(textwrap.fill(", ".join(donde_para(quietos)), 76,
                        initial_indent="  Y ahí se quedan. ",
                        subsequent_indent="  "))
if "turnos" in reglas:
    for yo, (nombre, cual) in enumerate(hilos):
        if yo and hilos[yo - 1][1] == cual:
            continue  # los del mismo oficio hacen lo mismo
        siempre = {e for e in salidas if not acaba(e, yo)}
        dice(f"{nombre} se queda sin turno", sin_turno(yo, siempre))
