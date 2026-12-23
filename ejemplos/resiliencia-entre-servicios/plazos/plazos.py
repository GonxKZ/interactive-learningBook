"""La misma petición atraviesa dos servicios, con prisa y sin ella."""


class Vencida(Exception):
    pass


class Reloj:
    ahora = 0


# region: servicio
def servicio(nombre, en_cola, trabaja, siguiente=None, plazo=None):
    """Si tiene `plazo`, es el que le pone a la llamada que hace él."""
    def atiende(reloj, quedan):
        limite = reloj.ahora + quedan
        reloj.ahora += en_cola
        if reloj.ahora + trabaja > limite:
            raise Vencida(f"{nombre} la tira a los {reloj.ahora} s")
        reloj.ahora += trabaja
        print(f"  {nombre} trabaja {trabaja} s y acaba a los {reloj.ahora}")
        if siguiente:
            pide = plazo or limite - reloj.ahora
            print(f"  {nombre} llama al siguiente y le da {pide} s")
            siguiente(reloj, pide)
    return atiende
# endregion


def prueba(titulo, plazo_de_b):
    print(titulo)
    c = servicio("C", en_cola=5, trabaja=4)
    b = servicio("B", en_cola=7, trabaja=1, siguiente=c, plazo=plazo_de_b)
    try:
        b(Reloj(), 10)
    except Vencida as motivo:
        print(f"  {motivo}")


print("A llama a B, y a los 10 s se marcha")
prueba("con un plazo fijo de 20 s en B", plazo_de_b=20)
prueba("pasando lo que queda", plazo_de_b=None)
