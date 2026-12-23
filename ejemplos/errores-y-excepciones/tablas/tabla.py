"""Lee la tabla de excepciones de una función: de qué llamada sale cada cosa y dónde se sigue."""
import sys

datos = open(sys.argv[1], "rb").read()


def numero(i, con_signo=False):
    """Un número en LEB128 y dónde acaba: siete bits por byte, y el octavo dice si sigue."""
    valor = desplazar = 0
    while True:
        byte = datos[i]
        i += 1
        valor |= (byte & 0x7F) << desplazar
        desplazar += 7
        if not byte & 0x80:
            break
    if con_signo and byte & 0x40:
        valor -= 1 << desplazar
    return valor, i


def acciones(lugar):
    """Las acciones van encadenadas: cada una dice a cuántos bytes está la siguiente."""
    lista = []
    while True:
        tipo, i = numero(lugar, True)
        siguiente, _ = numero(i, True)
        lista.append(f"catch {tipo}" if tipo > 0 else "limpiar")
        if siguiente == 0:
            return lista
        lugar = i + siguiente


assert datos[0] == 0xFF and datos[1] != 0xFF and datos[2 + 1] == 0x01
_, i = numero(2)
largo, i = numero(i + 1)
fin = i + largo
while i < fin:
    desde, i = numero(i)
    cuantos, i = numero(i)
    seguir, i = numero(i)
    accion, i = numero(i)
    que = acciones(fin + accion - 1) if accion else ["limpiar"]
    destino = f"seguir en {seguir:#04x} para {' o '.join(que)}" if seguir else "no hay nada que hacer"
    print(f"de {desde:#04x} a {desde + cuantos:#04x}: {destino}")
