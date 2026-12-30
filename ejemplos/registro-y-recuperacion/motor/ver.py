"""Una historia corta, contada paso a paso."""

import sys

from cortar import PAGINAS, nuevo_disco, saldos
from disco import Corte
from motor import PAGINA, SALDOS, Motor, Pagina
from quitar import Selectivo, solo_ganadoras
from recuperar import analiza, deshaz_perdedoras, recupera, rehaz
from registro import MIDE, Clase

CUENTAS = "ana bea caro dani eva fran".split()


# region: historia
def historia(motor):
    ana, bea, caro, dani, eva, fran = range(6)
    motor.suma_a(1, ana, -30)
    motor.suma_a(2, eva, -50)
    motor.suma_a(1, caro, +30)
    motor.confirma(1)
    motor.punto()
    motor.suma_a(3, dani, -10)
    motor.suma_a(2, bea, +20)
    motor.suma_a(3, fran, +10)
    motor.confirma(3)
    motor.suma_a(2, caro, +30)
    motor.suma_a(4, dani, +5)
    motor.confirma(4)
    motor.suma_a(5, ana, -1)
# endregion


def cuento(r, lsn):
    """Un apunte, en una línea. Los LSN van divididos entre 48."""
    texto = f"{lsn // MIDE:3}  "
    if r.tx:
        texto += f"T{r.tx}  "
    if r.clase in (Clase.CAMBIO, Clase.COMPENSA):
        cuenta = CUENTAS[r.pagina * SALDOS + r.hueco]
        texto += f"página {r.pagina}  {cuenta} {r.viejo} → {r.nuevo}"
        if r.clase == Clase.COMPENSA:
            texto += f"  (deshecho, sigue por {r.sigue // MIDE})"
    elif r.clase == Clase.ACTIVA:
        texto += f"activa, su último es {r.anterior // MIDE}"
    elif r.clase == Clase.SUCIA:
        texto += f"página {r.pagina} sucia desde {r.sigue // MIDE}"
    else:
        texto += r.clase.name.lower().replace("_", " ")
    return texto


class Contado(Motor):
    """El mismo motor, que va diciendo lo que hace."""

    callado = False

    def di(self, texto):
        if not self.callado:
            print(texto)

    def apunta(self, *partes, **campos):
        lsn = super().apunta(*partes, **campos)
        self.di(cuento(self.pendientes[-1][1], lsn))
        return lsn

    def asegura(self, lsn):
        antes = self.seguro
        super().asegura(lsn)
        if self.seguro > antes:
            self.di(f"{'':44}registro hasta {self.seguro // MIDE - 1}")

    def echa(self, numero):
        super().echa(numero)
        self.di(f"{'':44}página {numero}, con LSN"
                f" {self.memoria[numero].lsn // MIDE}")


def nombra(saldos_):
    return ", ".join(f"{c} {s}" for c, s in zip(CUENTAS, saldos_))


def tablas(motor):
    for tx, lsn in motor.activas.items():
        print(f"T{tx} sigue activa, y su último cambio es {lsn // MIDE}")
    for numero, lsn in motor.sucias.items():
        print(f"página {numero} sucia desde {lsn // MIDE}")


def rehaz_contando(motor):
    aplica = motor.aplica

    def anota(lsn, *cambio):
        aplica(lsn, *cambio)
        print(cuento(motor.lee(lsn), lsn))
    motor.aplica = anota
    rehaz(motor)
    del motor.aplica


def recupera_contando(disco):
    motor = Contado(disco)
    print("análisis")
    analiza(motor)
    tablas(motor)
    print("rehacer")
    rehaz_contando(motor)
    print("deshacer")
    deshaz_perdedoras(motor)
    motor.callado = True
    print("queda", nombra(saldos(motor)))


def apagado(corte=None):
    """El disco que queda si la luz se va al final de la historia."""
    disco = nuevo_disco()
    motor = Contado(disco)
    motor.callado = True
    historia(motor)
    return disco.tras_el_corte([], corte)


if __name__ == "__main__":
    match sys.argv[1]:
        case "historia":
            print(f"{'el registro, en memoria':44}lo que llega al disco")
            historia(Contado(nuevo_disco()))
        case "disco":
            disco = apagado()
            for n in range(PAGINAS):
                sitio = n * PAGINA.size
                p = Pagina(disco.lee("datos", sitio, PAGINA.size))
                nombres = CUENTAS[n * SALDOS:(n + 1) * SALDOS]
                print(f"página {n}, LSN {p.lsn // MIDE:2} ",
                      *(f"{c} {s} " for c, s in zip(nombres, p.saldos)))
        case "recupera":
            recupera_contando(apagado())
        case "otra-vez":
            # La luz se va antes de sincronizar. Han llegado dos apuntes.
            disco = apagado(corte=3)
            try:
                recupera_contando(disco)
            except Corte:
                print("se va la luz\n")
            recupera_contando(disco.tras_el_corte([0, 1]))
        case "solo-ganadoras":
            motor = recupera(apagado(), Selectivo, solo_ganadoras)
            print("queda", nombra(saldos(motor)))
