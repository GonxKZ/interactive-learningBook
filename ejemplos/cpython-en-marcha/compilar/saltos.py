"""Un `if` con cada vez más líneas dentro, hasta que el salto no cabe en un byte."""
import dis


def con_lineas(cuantas):
    texto = "def mitad(x):\n    if x > 2 * 3:\n" + "        x = x / 2\n" * cuantas + "    return x\n"
    sitio = {}
    exec(compile(texto, "mitad.py", "exec"), sitio)
    return sitio["mitad"].__code__


for cuantas in (1, 28, 29):
    codigo = con_lineas(cuantas)
    salto = next(una for una in dis.get_instructions(codigo) if una.opname == "POP_JUMP_IF_FALSE")
    escrito = codigo.co_code[salto.start_offset : salto.offset + 2]
    print(f"{cuantas} líneas: salta {salto.arg} huecos y se escribe {escrito.hex(' ')}")
