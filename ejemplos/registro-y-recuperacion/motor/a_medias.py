"""Una página que se queda a medio escribir, y cómo salvarla."""

from zlib import crc32

from cortar import nuevo_disco, saldos, trabaja, valen
from disco import Corte, pon
from motor import PAGINA, Motor
from recuperar import recupera


# region: copia
class ConCopia(Motor):
    def echa(self, numero):
        """Antes de pisar una página la deja entera en otro sitio."""
        pagina = self.memoria[numero]
        self.asegura(pagina.lsn)
        datos = numero.to_bytes(8, "little") + pagina.bytes()
        suma = crc32(datos).to_bytes(8, "little")
        self.disco.escribe("copia", 0, suma + datos)
        self.disco.sincroniza("copia")
        super().echa(numero)


def recupera_con_copia(disco):
    """Si la copia está entera, la página vuelve a su sitio."""
    suma, datos = (disco.lee("copia", 0, 8),
                   disco.lee("copia", 8, 8 + PAGINA.size))
    if crc32(datos) == int.from_bytes(suma, "little"):
        sitio = int.from_bytes(datos[:8], "little") * PAGINA.size
        disco.escribe("datos", sitio, datos[8:])
        disco.sincroniza("datos")
    return recupera(disco, ConCopia)
# endregion


def a_medias(motor, recuperar):
    """Corta en cada paso y parte lo que se estaba escribiendo."""
    probados, malos = 0, []
    for paso in range(1000):
        confirmadas = {"seguras": []}
        try:
            trabaja(motor(nuevo_disco(paso), 2), confirmadas)
            return probados, malos
        except Corte as corte:
            disco, *_ = corte.args
        for i, (archivo, sitio, datos) in enumerate(disco.en_camino):
            if archivo == "registro":  # de eso se ocupan las sumas
                continue
            for hasta in range(8, len(datos), 8):
                roto = disco.tras_el_corte(range(i))
                pon(roto.archivos, archivo, sitio, datos[:hasta])
                hay = saldos(recuperar(roto))
                probados += 1
                buenos = [*valen(confirmadas)]
                if hay not in buenos:
                    numero = sitio // PAGINA.size
                    malos.append((numero, hasta, hay, buenos[0]))


for titulo, motor, recuperar in (
    ("la página en su sitio", Motor, recupera),
    ("antes, una copia", ConCopia, recupera_con_copia),
):
    probados, malos = a_medias(motor, recuperar)
    print(f"{titulo:22} {len(malos):2} mal de {probados}")
    if malos:
        pagina, hasta, hay, debia = malos[0]
        print(f"   llegan {hasta} bytes de la página {pagina}")
        print("   queda   ", *hay)
        print("   debía   ", *debia)
