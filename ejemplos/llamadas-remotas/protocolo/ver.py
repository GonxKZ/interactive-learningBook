"""Una llamada, contada paquete a paquete."""

import sys
from functools import partial

from cabos import TaquillaLejos, despacha
from cliente import Cliente, LlamadaFallida
from red import Red
from servidor import Servidor
from taquilla import Taquilla


def enciende(red, taquilla, reloj=1000, **opciones):
    """Arranca el servidor y ofrece la taquilla."""
    servidor = Servidor(red, reloj, **opciones)
    servidor.exporta("Taquilla", partial(despacha, taquilla))
    red.sitios["servidor"] = servidor


def enlaza(red, **quien):
    """Pone un cliente en la red y pregunta al servidor lo que ofrece."""
    red.sitios["cliente"] = Cliente(red, **quien)
    enlace = red.sitios["servidor"].importa("Taquilla")
    return TaquillaLejos(red.sitios["cliente"], enlace)


def compra(red, lejos, nombre):
    try:
        red.di(f"{nombre} tiene la butaca {lejos.compra(nombre)}")
    except LlamadaFallida as fallo:
        red.di(f"{nombre} no sabe si tiene entrada: {fallo}")


# region: usuario
def seguidas(red, lejos):
    for nombre in "ana", "bea", "caro":
        compra(red, lejos, nombre)
    red.espera(1000)


def despacio(red, lejos):
    for nombre in "ana", "bea":
        compra(red, lejos, nombre)
        red.espera(1000)
# endregion


# region: reinicios
def cae_el_servidor(red, taquilla, **opciones):
    """Vende la butaca de bea, y se apaga antes de que se sepa."""
    enciende(red, taquilla, **opciones)
    lejos = enlaza(red)
    compra(red, lejos, "ana")
    red.dentro_de(20, red.di, "el servidor se apaga")
    red.dentro_de(20, red.sitios.pop, "servidor")
    red.dentro_de(60, red.di, "vuelve, con otro reloj")
    red.dentro_de(60, partial(enciende, red, taquilla, 1060, **opciones))
    compra(red, lejos, "bea")


def cae_el_cliente(red, taquilla, conversacion):
    enciende(red, taquilla)
    seguidas(red, enlaza(red))
    red.di("el cliente se apaga y vuelve")
    compra(red, enlaza(red, conversacion=conversacion), "dani")
# endregion


def butaca_ajena(red, taquilla):
    """El cliente se apaga nada más comprar, y no cambia de número."""
    enciende(red, taquilla)
    compra(red, enlaza(red), "ana")
    red.espera(50)
    red.di("el cliente se apaga y vuelve")
    compra(red, enlaza(red), "dani")


def normal(hace, **opciones):
    def caso(red, taquilla):
        enciende(red, taquilla, **opciones)
        hace(red, enlaza(red))
    return caso


CASOS = {
    "seguidas": (normal(seguidas), []),
    "despacio": (normal(despacio), []),
    "larga": (normal(lambda *red_y_lejos: compra(*red_y_lejos, "ana"),
                     tarda=150), []),
    "se-pierde-la-llamada": (normal(seguidas), [3]),
    "se-pierde-el-resultado": (normal(seguidas), [4]),
    "sin-tabla": (normal(seguidas, con_tabla=False), [4]),
    "cae-el-servidor": (cae_el_servidor, [4]),
    "sin-identificador": (partial(cae_el_servidor, comprueba=False), [4]),
    "cae-el-cliente": (partial(cae_el_cliente, conversacion=2), []),
    "sin-conversacion": (partial(cae_el_cliente, conversacion=1), []),
    "butaca-ajena": (butaca_ajena, []),
}

if __name__ == "__main__":
    caso, se_pierden = CASOS[sys.argv[1]]
    red, taquilla = Red(pierde=se_pierden), Taquilla()
    caso(red, taquilla)
    print(f"{red.enviados} paquetes. Entradas vendidas:", *taquilla.vendidas)
