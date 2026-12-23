"""Las instrucciones de la JVM que hacen falta para `suma`. Hay unas doscientas."""
import struct

# region: tabla
# Número de cada instrucción, su nombre y los datos que lleva detrás.
NOMBRES = {
    0x10: ("bipush", ">b"), 0x57: ("pop", ""), 0x60: ("iadd", ""),
    0x84: ("iinc", ">Bb"), 0xA4: ("if_icmple", ">h"), 0xAC: ("ireturn", ""),
    **{0x1A + n: (f"iload_{n}", "") for n in range(4)},
    **{0x2A + n: (f"aload_{n}", "") for n in range(4)},
    **{0x3B + n: (f"istore_{n}", "") for n in range(4)},
}
# endregion

def lee(codigo, en):
    """El nombre de la instrucción que hay en un sitio, sus datos y dónde empieza la siguiente."""
    nombre, forma = NOMBRES[codigo[en]]
    datos = struct.unpack_from(forma, codigo, en + 1) if forma else ()
    if forma == ">h":                      # los saltos se guardan como distancia
        datos = (en + datos[0],)
    return nombre, datos, en + 1 + (struct.calcsize(forma) if forma else 0)
