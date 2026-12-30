"""Una de las copias es un traidor. Se inventan historias al azar, con los
mensajes en cualquier orden, y se busca una en la que dos copias leales
hagan cosas distintas."""

import sys
from random import Random

from replica import Mensaje, Reglas, Replica

ORDENES = "A", "B"


class Mundo:
    def __init__(self, traidor, reglas):
        self.traidor, self.reglas = traidor, reglas
        self.leales = {n: Replica(n, reglas) for n in range(reglas.copias)
                       if n != traidor}
        self.mandados = {}      # lo que ha mandado de verdad un leal
        self.llegados = set()
        self.apunta([])
        if traidor != 0:
            primero = self.leales[0]
            propone = primero.manda("propone", "A")
            primero.aceptada[0] = propone[0]
            self.apunta(propone)

    def apunta(self, mensajes):
        for uno in mensajes:
            self.mandados[uno] = None
            if uno.tipo == "propone":       # sin lo que llevaba grapado
                self.mandados[uno._replace(prueba=())] = None

    # region: vale
    def vale(self, mensaje):
        """El traidor firma lo que quiera con su nombre, y de los demás
        solo tiene lo que ellos han mandado."""
        if mensaje.quien != self.traidor:
            return mensaje in self.mandados
        return (mensaje.tipo == "cambia" and not self.reglas.con_pruebas
                or all(map(self.vale, mensaje.prueba)))
    # endregion

    def ocurre(self, suceso):
        """Hace lo que toca, si se puede. Un suceso es una copia y lo que
        le llega, o `None` si se le acaba el plazo."""
        quien, mensaje = suceso
        if mensaje is None:
            self.apunta(self.leales[quien].se_cansa())
        elif self.vale(mensaje) and suceso not in self.llegados:
            self.llegados.add(suceso)
            self.apunta(self.leales[quien].recibe(mensaje))
        else:
            return False
        return True

    def se_ha_roto(self):
        """Dos copias leales que han empezado por cosas distintas."""
        return len({uno.hechas[0] for uno in self.leales.values()
                    if uno.hechas}) > 1


# region: miente
def miente(mundo, azar):
    """Un mensaje cualquiera de los que podría firmar el traidor."""
    vista, orden = azar.randrange(3), azar.choice(ORDENES)
    tipo = azar.choice(("propone", "prepara", "confirma", "cambia"))
    prueba = ()
    if tipo == "propone" and vista:
        cartas = sorted(mundo.mandados)
        azar.shuffle(cartas)
        cambios = {uno.quien: uno for uno in cartas
                   if uno.tipo == "cambia" and uno.vista == vista}
        suyo = Mensaje("cambia", vista, "", mundo.traidor)
        prueba = *cambios.values(), suyo
    elif tipo == "cambia":
        orden, prueba = "", azar.choice(((), *preparadas(mundo, vista)))
    return Mensaje(tipo, vista, orden, mundo.traidor, prueba)
# endregion


def preparadas(mundo, vista):
    """Lo que el traidor puede decir que tenía preparado."""
    for antes in range(vista):
        for orden in ORDENES:
            primario = antes % mundo.reglas.copias
            firman = [Mensaje("propone", antes, orden, primario)] + [
                Mensaje("prepara", antes, orden, quien)
                for quien in range(mundo.reglas.copias)
                if quien != primario]
            tiene = tuple(filter(mundo.vale, firman))
            if not mundo.reglas.con_pruebas:
                yield firman[0],
            elif (tiene and tiene[0].tipo == "propone"
                    and len(tiene) >= mundo.reglas.hacen_falta):
                yield tiene


def historia(semilla, reglas, pasos=60):
    azar = Random(semilla)
    traidor = azar.randrange(reglas.copias)
    mundo, sucesos = Mundo(traidor, reglas), []
    for _ in range(pasos):
        quien = azar.choice(list(mundo.leales))
        dado = azar.random()
        faltan = [uno for uno in mundo.mandados if uno.quien != quien
                  and (quien, uno) not in mundo.llegados
                  and (uno.prueba or uno.tipo != "propone"
                       or uno.vista == 0)]
        if dado < 0.6 and faltan:
            suceso = quien, azar.choice(faltan)
        elif dado < 0.65 and mundo.leales[quien].vista < 2:
            suceso = quien, None
        else:
            suceso = quien, miente(mundo, azar)
        if mundo.ocurre(suceso):
            sucesos.append(suceso)
        if mundo.se_ha_roto():
            return True, (traidor, sucesos)
    return any(uno.hechas for uno in mundo.leales.values()), None


def rompe(traidor, reglas, sucesos):
    mundo = Mundo(traidor, reglas)
    return all(map(mundo.ocurre, sucesos)) and mundo.se_ha_roto()


def acorta(traidor, reglas, sucesos):
    """Quita sucesos mientras la historia siga acabando mal."""
    lugar = 0
    while lugar < len(sucesos):
        sin = sucesos[:lugar] + sucesos[lugar + 1:]
        if rompe(traidor, reglas, sin):
            sucesos, lugar = sin, 0
        else:
            lugar += 1
    return sucesos


def dice(copia, mensaje):
    if mensaje is None:
        return f"{copia.vista}   se cansa de esperar"
    que = f"{mensaje.tipo} {mensaje.orden}".strip()
    if mensaje.tipo == "cambia":
        trae = mensaje.prueba and mensaje.prueba[0].orden
        que += f", con {trae} preparada" if trae else ", sin nada"
    return f"{mensaje.vista}   recibe de C{mensaje.quien} «{que}»"


def cuenta(nombre):
    """La historia más corta de las que acaban mal, sin lo que sobra."""
    reglas = CASOS[nombre]
    malas = [una for semilla in range(1000)
             if (una := historia(semilla, reglas)[1])]
    cortas = [(traidor, acorta(traidor, reglas, sucesos))
              for traidor, sucesos in malas]
    traidor, sucesos = min(cortas, key=lambda una: len(una[1]))
    print(f"{nombre}. El traidor es C{traidor}")
    print("      vista")
    mundo = Mundo(traidor, reglas)
    for quien, mensaje in sucesos:
        copia = mundo.leales[quien]
        antes = len(copia.hechas)
        print(f"  C{quien}  {dice(copia, mensaje)}")
        mundo.ocurre((quien, mensaje))
        for orden in copia.hechas[antes:]:
            print(f"          y aplica {orden}")


CASOS = {
    "todas las reglas": Reglas(),
    "tres copias, y bastan dos": Reglas(copias=3, hacen_falta=2),
    "cuatro copias, y bastan dos": Reglas(hacen_falta=2),
    "sin la fase de confirmar": Reglas(con_confirmacion=False),
    "cambios de vista sin pruebas": Reglas(con_pruebas=False),
}

if __name__ == "__main__" and sys.argv[1] == "cuantas":
    print("                              historias  se aplica  acaban mal")
    for nombre, reglas in CASOS.items():
        veces = 8000 if reglas == Reglas() else 2000
        salen = [historia(semilla, reglas) for semilla in range(veces)]
        print(f"{nombre:30}{veces:9}{sum(algo for algo, _ in salen):11}"
              f"{sum(mala is not None for _, mala in salen):12}")
elif __name__ == "__main__":
    cuenta(sys.argv[1])
