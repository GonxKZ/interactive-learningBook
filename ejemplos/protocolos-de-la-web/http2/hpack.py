"""Las cabeceras de HTTP/2, según el RFC 7541."""

# region tabla
FIJA = [
    (nombre, valor)
    for nombre, _, valor in (
        renglon.partition("=")
        for renglon in """\
:authority
:method=GET
:method=POST
:path=/
:path=/index.html
:scheme=http
:scheme=https
:status=200
:status=204
:status=206
:status=304
:status=400
:status=404
:status=500
accept-charset
accept-encoding=gzip, deflate
accept-language
accept-ranges
accept
access-control-allow-origin
age
allow
authorization
cache-control
content-disposition
content-encoding
content-language
content-length
content-location
content-range
content-type
cookie
date
etag
expect
expires
from
host
if-match
if-modified-since
if-none-match
if-range
if-unmodified-since
last-modified
link
location
max-forwards
proxy-authenticate
proxy-authorization
range
referer
refresh
retry-after
server
set-cookie
strict-transport-security
transfer-encoding
user-agent
vary
via
www-authenticate""".splitlines()
    )
]
# endregion tabla

# region huffman
# Cuántos bits ocupa cada octeto, del 0 al 255. El 256 es el final.
BITS = [
    13, 23, 28, 28, 28, 28, 28, 28, 28, 24, 30, 28, 28, 30, 28, 28,
    28, 28, 28, 28, 28, 28, 30, 28, 28, 28, 28, 28, 28, 28, 28, 28,
    6, 10, 10, 12, 13, 6, 8, 11, 10, 10, 8, 11, 8, 6, 6, 6,
    5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 7, 8, 15, 6, 12, 10,
    13, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7,
    7, 7, 7, 7, 7, 7, 7, 7, 8, 7, 8, 13, 19, 13, 14, 6,
    15, 5, 6, 5, 6, 5, 6, 6, 6, 5, 7, 7, 6, 6, 6, 5,
    6, 7, 6, 5, 5, 6, 7, 7, 7, 7, 7, 15, 11, 14, 13, 28,
    20, 22, 20, 20, 22, 22, 22, 23, 22, 23, 23, 23, 23, 23, 24, 23,
    24, 24, 22, 23, 24, 23, 23, 23, 23, 21, 22, 23, 22, 23, 23, 24,
    22, 21, 20, 22, 22, 23, 23, 21, 23, 22, 22, 24, 21, 22, 23, 23,
    21, 21, 22, 21, 23, 22, 23, 23, 20, 22, 22, 22, 23, 22, 22, 23,
    26, 26, 20, 19, 22, 23, 22, 25, 26, 26, 26, 27, 27, 26, 24, 25,
    19, 21, 26, 27, 27, 26, 27, 24, 21, 21, 26, 26, 28, 27, 27, 27,
    20, 24, 20, 21, 22, 21, 21, 23, 22, 22, 25, 25, 24, 24, 26, 23,
    26, 27, 26, 26, 27, 27, 27, 27, 27, 28, 27, 27, 27, 27, 27, 26,
    30,
]


def repartir(bits):
    """Un código por símbolo, contando desde cero y del más corto al más largo."""
    codigos, codigo, antes = {}, -1, 0
    for simbolo in sorted(range(len(bits)), key=lambda s: (bits[s], s)):
        codigo = (codigo + 1) << (bits[simbolo] - antes)
        antes = bits[simbolo]
        codigos[simbolo] = f"{codigo:0{antes}b}"
    return codigos


CODIGOS = repartir(BITS)
SIMBOLOS = {codigo: simbolo for simbolo, codigo in CODIGOS.items()}


def apretar(texto):
    bits = "".join(CODIGOS[octeto] for octeto in texto.encode())
    bits += "1" * (-len(bits) % 8)
    return int(bits or "0", 2).to_bytes(len(bits) // 8)


def soltar(octetos):
    salida, codigo = bytearray(), ""
    for bit in "".join(f"{octeto:08b}" for octeto in octetos):
        codigo += bit
        if codigo in SIMBOLOS:
            salida.append(SIMBOLOS[codigo])
            codigo = ""
    return salida.decode()
# endregion huffman


# region numeros
def poner_numero(numero, bits, arriba=0):
    """Un número en los `bits` de abajo de un octeto, y en más si no cabe."""
    lleno = (1 << bits) - 1
    if numero < lleno:
        return bytes([arriba | numero])
    octetos, numero = [arriba | lleno], numero - lleno
    while numero >= 128:
        octetos.append(128 | numero & 127)
        numero >>= 7
    return bytes([*octetos, numero])


def sacar_numero(datos, i, bits):
    lleno = (1 << bits) - 1
    numero, i = datos[i] & lleno, i + 1
    if numero == lleno:
        corrido = 0
        while True:
            numero += (datos[i] & 127) << corrido
            corrido, i = corrido + 7, i + 1
            if datos[i - 1] < 128:
                break
    return numero, i
# endregion numeros


def poner_texto(texto):
    corto = apretar(texto)
    if len(corto) < len(texto):
        return poner_numero(len(corto), 7, 0x80) + corto
    return poner_numero(len(texto), 7) + texto.encode()


def sacar_texto(datos, i):
    apretado = datos[i] & 0x80
    largo, i = sacar_numero(datos, i, 7)
    trozo = datos[i : i + largo]
    return (soltar(trozo) if apretado else trozo.decode()), i + largo


class Tabla:
    """Lo que recuerda un lado de la conexión. El otro lleva una copia igual."""

    # region tabla-que-crece
    def __init__(self, tope=4096):
        self.nuevas, self.tope = [], tope

    def ocupa(self):
        return sum(len(n) + len(v) + 32 for n, v in self.nuevas)

    def recordar(self, *cabeceras):
        self.nuevas = [*cabeceras, *self.nuevas]
        while self.ocupa() > self.tope:
            self.nuevas.pop()

    def todas(self):
        return FIJA + self.nuevas
    # endregion tabla-que-crece

    # region escribir
    def escribir(self, cabeceras):
        """Devuelve los octetos de cada cabecera, por separado."""
        trozos = []
        for cabecera in cabeceras:
            conocidas = self.todas()
            nombres = [nombre for nombre, _ in conocidas]
            if cabecera in conocidas:
                trozos.append(poner_numero(conocidas.index(cabecera) + 1, 7, 0x80))
                continue
            nombre, valor = cabecera
            if nombre in nombres:
                trozo = poner_numero(nombres.index(nombre) + 1, 6, 0x40)
            else:
                trozo = b"\x40" + poner_texto(nombre)
            trozos.append(trozo + poner_texto(valor))
            self.recordar(cabecera)
        return trozos
    # endregion escribir

    def leer(self, datos):
        """Devuelve cada cabecera con los octetos en los que venía."""
        cabeceras, i = [], 0
        while i < len(datos):
            desde, octeto = i, datos[i]
            if octeto & 0x80:  # está entera en la tabla
                indice, i = sacar_numero(datos, i, 7)
                cabecera = self.todas()[indice - 1]
            elif octeto & 0xE0 == 0x20:  # cambia el tope de la tabla
                self.tope, i = sacar_numero(datos, i, 5)
                self.recordar()
                continue
            else:
                recordar = octeto & 0x40
                indice, i = sacar_numero(datos, i, 6 if recordar else 4)
                if indice:
                    nombre = self.todas()[indice - 1][0]
                else:
                    nombre, i = sacar_texto(datos, i)
                valor, i = sacar_texto(datos, i)
                cabecera = (nombre, valor)
                if recordar:
                    self.recordar(cabecera)
            cabeceras.append((cabecera, datos[desde:i]))
        return cabeceras
