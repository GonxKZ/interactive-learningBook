"""Una serie de medidas, comprimida como en Gorilla."""

import math
import random
import struct
import sys


def en_bits(numero, cuantos):
    return format(numero & (1 << cuantos) - 1, f"0{cuantos}b")


def de_coma(valor):
    """Los 64 bits de un número de coma flotante, como entero."""
    return struct.unpack(">Q", struct.pack(">d", valor))[0]


# region: horas
TRAMOS = ((-63, 64, "10", 7), (-255, 256, "110", 9),
          (-2047, 2048, "1110", 12))


def hora_en_bits(cambio):
    """`cambio` es lo que va de una diferencia a la anterior."""
    if cambio == 0:
        return "0"
    for desde, hasta, marca, cuantos in TRAMOS:
        if desde <= cambio <= hasta:
            return marca + en_bits(cambio, cuantos)
    return "1111" + en_bits(cambio, 32)
# endregion


# region: valores
def valor_en_bits(valor, anterior, hueco):
    """Devuelve los bits, y qué hueco ocupaba lo distinto."""
    distinto = de_coma(valor) ^ de_coma(anterior)
    if distinto == 0:
        return "0", hueco
    ceros = min(64 - distinto.bit_length(), 31)
    cola = (distinto & -distinto).bit_length() - 1
    if hueco and ceros >= hueco[0] and cola >= hueco[1]:
        largo = 64 - hueco[0] - hueco[1]
        return "10" + en_bits(distinto >> hueco[1], largo), hueco
    largo = 64 - ceros - cola
    return ("11" + en_bits(ceros, 5) + en_bits(largo, 6)
            + en_bits(distinto >> cola, largo)), (ceros, cola)
# endregion


def comprime(puntos, empieza):
    """Los bits de la cabecera, y los de cada punto."""
    (hora, valor), *siguen = puntos
    trozos = [(en_bits(empieza, 64), ""),
              (en_bits(hora - empieza, 14), en_bits(de_coma(valor), 64))]
    salto, hueco = hora - empieza, None
    for otra, nuevo in siguen:
        bits, hueco = valor_en_bits(nuevo, valor, hueco)
        trozos.append((hora_en_bits(otra - hora - salto), bits))
        salto, hora, valor = otra - hora, otra, nuevo
    return trozos


def expande(bits, cuantos):
    """El camino de vuelta."""
    sitio = 0

    def coge(n):
        nonlocal sitio
        sitio += n
        return int(bits[sitio - n:sitio], 2)

    empieza = coge(64)
    salto = coge(14)
    hora, crudo, hueco = empieza + salto, coge(64), None
    puntos = [(hora, crudo)]
    while len(puntos) < cuantos:
        marca = 0
        while marca < 4 and coge(1):
            marca += 1
        if marca:
            largo = (7, 9, 12, 32)[marca - 1]
            cambio = coge(largo)
            if cambio > 1 << largo - 1:
                cambio -= 1 << largo
            salto += cambio
        hora += salto
        if coge(1):
            if coge(1):
                ceros, largo = coge(5), coge(6) or 64
                hueco = ceros, 64 - ceros - largo
            crudo ^= coge(64 - sum(hueco)) << hueco[1]
        puntos.append((hora, crudo))
    return puntos


def ida_y_vuelta(puntos, empieza):
    trozos = comprime(puntos, empieza)
    bits = "".join(hora + valor for hora, valor in trozos)
    vuelven = expande(bits, len(puntos))
    assert vuelven == [(hora, de_coma(valor)) for hora, valor in puntos]
    return trozos, len(bits)


def figura():
    las_dos = 2 * 3600
    puntos = [(las_dos + 62, 12.0), (las_dos + 122, 12.0),
              (las_dos + 182, 24.0)]
    trozos, total = ida_y_vuelta(puntos, las_dos)
    for quien, (hora, valor) in zip(
            ("cabecera", "12, a las 2:01:02", "12, a las 2:02:02",
             "24, a las 2:03:02"), trozos):
        print(f"{quien:19}{len(hora) + len(valor):3} bits"
              + (f"   {hora} {valor}" if len(hora + valor) < 40 else ""))
    print(f"{total} bits, {total / 8:.1f} bytes en lugar de 48")


# region: series
def series():
    azar = random.Random(26)
    grados = [round(22 + 3 * math.sin(n / 19) + azar.gauss(0, 0.1), 1)
              for n in range(120)]
    return {
        "un interruptor que no cambia": [1.0] * 120,
        "peticiones por minuto": [
            float(int(900 + azar.gauss(0, 30))) for _ in range(120)],
        "grados, con un decimal": grados,
        "los mismos, en décimas": [float(round(10 * g)) for g in grados],
        "un número cualquiera": [azar.random() for _ in range(120)],
    }
# endregion


def medidas():
    azar = random.Random(2015)
    minutos = [60 * n + (azar.random() < 0.04) for n in range(1, 121)]
    print("dos horas, a una medida por minuto")
    print(f"{'':30}{'bits, la hora':>14}{'el valor':>10}"
          f"{'bytes por punto':>17}")
    for nombre, valores in series().items():
        trozos, total = ida_y_vuelta(list(zip(minutos, valores)), 0)
        horas = sum(len(hora) for hora, _ in trozos[2:]) / 118
        largos = sum(len(valor) for _, valor in trozos[2:]) / 118
        print(f"{nombre:30}{horas:14.1f}{largos:10.1f}"
              f"{total / 8 / 120:17.2f}")
    print()
    for grados in 24.5, 24.6, 24.7:
        decimas = round(10 * grados)
        print(f"{grados}  {de_coma(grados):016x}"
              f"      {decimas}  {de_coma(decimas):016x}")


{"figura": figura, "medidas": medidas}[sys.argv[1]]()
