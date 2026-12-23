"""El mismo motor al que le falta una pieza, y qué cortes lo rompen."""

from functools import partial

from cortar import prueba
from motor import Motor
from recuperar import CAMBIOS, recupera, rehaz
from registro import MIDE, Clase, codifica


# region: piezas
class SinRegla1(Motor):
    """Echa la página sin mirar si su apunte ha llegado."""

    def echa(self, numero):
        guardada, self.asegura = self.asegura, lambda lsn: None
        super().echa(numero)
        self.asegura = guardada


class SinRegla2(Motor):
    """Asegura solo el apunte que le piden, sin los de delante."""

    def asegura(self, lsn):
        resto = []
        for sitio, apunte in self.pendientes:
            datos = codifica(apunte, self.suma)
            self.suma = int.from_bytes(datos[:4], "little")
            if sitio == lsn:
                self.disco.escribe("registro", sitio, datos)
        self.disco.sincroniza("registro")


class SinRegla3(Motor):
    """Dice que ha confirmado sin esperar al disco."""

    def confirma(self, tx):
        self.apunta(Clase.CONFIRMA, tx)
        del self.activas[tx]


class SinCompensar(Motor):
    """Deshace sin apuntarlo."""

    def deshaz(self, lsn):
        r = self.lee(lsn)
        pagina = self.pagina(r.pagina)
        self.aplica(pagina.lsn, r.pagina, r.hueco, r.viejo - r.nuevo)
        return r.anterior


class Selectivo(Motor):
    """Deshace solo lo que está en la página, que para eso tiene su LSN."""

    def deshaz(self, lsn):
        r = self.lee(lsn)
        if r.clase == Clase.CAMBIO and self.pagina(r.pagina).lsn < lsn:
            return r.anterior
        return super().deshaz(lsn)


class SinCadena(Motor):
    """La suma de cada apunte no cuenta con la del anterior."""

    suma = property(lambda self: 0, lambda self, _: None)
# endregion


# region: rehacer
def solo_ganadoras(motor):
    """Rehace lo confirmado y deja lo demás como esté en el disco."""
    rehaz_si(motor, lambda r, lsn, pagina:
             r.tx not in motor.activas and pagina.lsn < lsn)


def sin_mirar(motor):
    """Rehace sin comprobar si la página ya tiene el cambio."""
    rehaz_si(motor, lambda r, lsn, pagina: True)


def rehaz_si(motor, toca):
    sucias, motor.sucias = motor.sucias, {}
    desde = min(sucias.values(), default=motor.fin)
    for lsn in range(desde, motor.fin, MIDE):
        r = motor.lee(lsn)
        if r.clase in CAMBIOS and lsn >= sucias.get(r.pagina, motor.fin):
            if toca(r, lsn, motor.pagina(r.pagina)):
                motor.aplica(lsn, r.pagina, r.hueco, r.nuevo - r.viejo)


def desde_el_punto(motor):
    """Rehace desde el último punto de control."""
    inicio = int.from_bytes(motor.disco.lee("registro", 0, 8), "little")
    motor.sucias = {n: max(lsn, inicio) for n, lsn in motor.sucias.items()}
    rehaz(motor)
# endregion


PIEZAS = {
    "nada, está entero": {},
    "la regla 1": {"motor": SinRegla1},
    "la regla 2": {"motor": SinRegla2},
    "la regla 3": {"motor": SinRegla3},
    "encadenar las sumas": {"motor": SinCadena},
    "mirar el LSN al rehacer": {"rehaz": sin_mirar},
    "empezar por la sucia más antigua": {"rehaz": desde_el_punto},
    "rehacer a las perdedoras": {"motor": Selectivo,
                                 "rehaz": solo_ganadoras},
    "apuntar lo que se deshace": {"motor": SinCompensar},
}

if __name__ == "__main__":
    print(f"{'se quita':>33}  {'un corte':>12}  {'dos cortes':>14}")
    for nombre, piezas in PIEZAS.items():
        una, mal, dos, peor = prueba(partial(recupera, **piezas),
                                     piezas.get("motor", Motor))
        print(f"{nombre:>33}  {mal:4} de {una:4}  {peor:5} de {dos:5}")
