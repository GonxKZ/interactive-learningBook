"""Lee una interfaz y escribe los dos cabos."""

import inspect
import struct

from interfaz import Taquilla


def pon_int(n):
    return struct.pack(">i", n)


def saca_int(datos):
    return struct.unpack_from(">i", datos)[0], datos[4:]


def pon_str(texto):
    octetos = texto.encode()
    return pon_int(len(octetos)) + octetos


def saca_str(datos):
    largo, datos = saca_int(datos)
    return datos[:largo].decode(), datos[largo:]


# region: genera
def genera(interfaz):
    nombre = interfaz.__name__
    lejos = [f"class {nombre}Lejos:",
             "    def __init__(self, rpc, enlace):",
             "        self.rpc, self.enlace = rpc, enlace"]
    despacho = ["def despacha(servidor, cual, datos):", "    match cual:"]
    metodos = [m for m in vars(interfaz).values() if inspect.isfunction(m)]
    for cual, metodo in enumerate(metodos):
        _, *tipos = inspect.signature(metodo).parameters.values()
        devuelve = metodo.__annotations__["return"].__name__
        nombres = ", ".join(t.name for t in tipos)
        firma = ", ".join(["self", *(t.name for t in tipos)])
        pon = " + ".join(f"pon_{t.annotation.__name__}({t.name})"
                         for t in tipos)
        lejos += ["",
                  f"    def {metodo.__name__}({firma}):",
                  f"        datos = {pon or 'bytes()'}",
                  f"        datos = self.rpc.llama(self.enlace, {cual}, datos)",
                  f"        return saca_{devuelve}(datos)[0]"]
        despacho += [f"        case {cual}:"]
        despacho += [f"            {t.name}, datos = "
                     f"saca_{t.annotation.__name__}(datos)" for t in tipos]
        despacho += [f"            return pon_{devuelve}("
                     f"servidor.{metodo.__name__}({nombres}))"]
    return "\n".join([*lejos, "", "", *despacho])
# endregion


exec(genera(Taquilla))  # deja aquí TaquillaLejos y despacha

if __name__ == "__main__":
    print(genera(Taquilla))
