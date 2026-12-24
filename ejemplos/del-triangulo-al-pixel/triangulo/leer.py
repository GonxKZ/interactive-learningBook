import json
import struct
from pathlib import Path

LETRA = {5121: "B", 5123: "H", 5126: "f"}
CUANTOS = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}

escena = json.loads(Path("triangulo.gltf").read_text())
bufer = Path(escena["buffers"][0]["uri"]).read_bytes()


# region: seguir
def seguir(numero):
    """Los valores de un accessor, uno por vértice."""
    a = escena["accessors"][numero]
    vista = escena["bufferViews"][a["bufferView"]]
    formato = "<" + str(CUANTOS[a["type"]]) + LETRA[a["componentType"]]
    paso = vista.get("byteStride", struct.calcsize(formato))
    empieza = vista["byteOffset"] + a["byteOffset"]
    return [
        struct.unpack_from(formato, bufer, empieza + i * paso)
        for i in range(a["count"])
    ]
# endregion


for nombre, numero in escena["meshes"][0]["primitives"][0]["attributes"].items():
    print(f"{nombre:<9}", *seguir(numero))
