"""Del nombre de una propiedad al byte en el que está, sin copiar nada."""
import json
import struct

glb = memoryview(open("casa.glb", "rb").read())
largo, = struct.unpack_from("<I", glb, 12)
doc = json.loads(bytes(glb[20:20 + largo]))
binario = glb[20 + largo + 8:]

FORMATO = {5123: ("H", 2), 5126: ("f", 4)}
CUANTOS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}


# region: elemento
def elemento(accessor, i):
    """El sitio del elemento `i` dentro del binario, y lo que vale."""
    a = doc["accessors"][accessor]
    vista = doc["bufferViews"][a["bufferView"]]
    letra, bytes_ = FORMATO[a["componentType"]]
    n = CUANTOS[a["type"]]
    paso = vista.get("byteStride", bytes_ * n)
    sitio = vista.get("byteOffset", 0) + a.get("byteOffset", 0) + i * paso
    return sitio, struct.unpack_from(f"<{n}{letra}", binario, sitio)
# endregion


primitiva = doc["meshes"][0]["primitives"][0]
posicion = primitiva["attributes"]["POSITION"]
for nombre, i in (("POSITION", 0), ("POSITION", 3), ("TEXCOORD_0", 3)):
    sitio, valor = elemento(primitiva["attributes"][nombre], i)
    print(f"{nombre:11} {i}: byte {sitio:3} del binario, {valor}")
sitio, _ = elemento(posicion, 3)
en_archivo = 20 + largo + 8 + sitio
print(f"la x del vértice 3 está en el byte {en_archivo} del archivo:",
      bytes(glb[en_archivo:en_archivo + 4]).hex(" "))
