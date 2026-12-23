import sys

IDA = 28  # milisegundos de Nueva York a Londres por una fibra
SEGMENTO = 1460


def pedir(tamaño, tls, servidor, ventana=10, nueva=True):
    """Dice qué llega y cuándo. No cuenta el ancho de banda ni las pérdidas."""
    reloj = 0
    if nueva:
        reloj += 2 * IDA
        yield reloj, "TCP está abierto"
        for _ in range(tls):
            reloj += 2 * IDA
        if tls:
            yield reloj, "TLS está listo"
    yield reloj, "sale la petición"
    reloj += IDA + servidor
    yield reloj, "la respuesta está hecha"
    faltan = -(-tamaño // SEGMENTO)
    while faltan > 0:
        van = min(faltan, ventana)
        faltan -= van
        yield reloj + IDA, f"llegan {van} segmentos y faltan {faltan}"
        reloj += 2 * IDA
        ventana *= 2


def contar(titulo, **como):
    print(titulo)
    for cuando, que in pedir(**como):
        print(f"{cuando:5} ms  {que}")


match sys.argv[1]:
    case "primera":
        contar("Una página de 14 KB", tamaño=14_000, tls=2, servidor=1)
    case "nueva":
        contar("64 KB, conexión nueva", tamaño=65_535, tls=0, servidor=40)
    case "abierta":
        contar("64 KB, conexión ya abierta y con la ventana crecida",
               tamaño=65_535, tls=0, servidor=40, ventana=45, nueva=False)
    case "ventanas":
        for ventana in 1, 2, 4, 10, 45:
            *_, (cuando, _) = pedir(65_535, 0, 40, ventana)
            print(f"empezando con {ventana:2} segmentos, {cuando} ms")
