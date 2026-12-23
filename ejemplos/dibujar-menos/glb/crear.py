"""Escribe casa.glb, la fachada de una casa con cinco vértices y tres triángulos."""
import json
import struct

vertices = [  # x, y, z y dónde cae en la textura
    (-1.0, 0.0, 0.0, 0.0, 1.0),
    (1.0, 0.0, 0.0, 1.0, 1.0),
    (1.0, 1.0, 0.0, 1.0, 0.4),
    (0.25, 1.75, 0.0, 0.625, 0.0),
    (-1.0, 1.0, 0.0, 0.0, 0.4),
]
indices = [0, 1, 2, 0, 2, 4, 4, 2, 3]

# region: binario
de_indices = struct.pack("<9H", *indices)
de_indices += bytes(-len(de_indices) % 4)  # los vértices, en múltiplo de 4
de_vertices = b"".join(struct.pack("<5f", *v) for v in vertices)
binario = de_indices + de_vertices
# endregion

# region: descripcion
descripcion = {
    "asset": {"version": "2.0"},
    "meshes": [{"primitives": [{
        "indices": 0, "attributes": {"POSITION": 1, "TEXCOORD_0": 2}}]}],
    "accessors": [
        {"bufferView": 0, "componentType": 5123, "count": 9,
         "type": "SCALAR"},
        {"bufferView": 1, "byteOffset": 0, "componentType": 5126,
         "count": 5, "type": "VEC3",
         "min": [-1, 0, 0], "max": [1, 1.75, 0]},
        {"bufferView": 1, "byteOffset": 12, "componentType": 5126,
         "count": 5, "type": "VEC2"},
    ],
    "bufferViews": [
        {"buffer": 0, "byteLength": 18, "target": 34963},
        {"buffer": 0, "byteOffset": len(de_indices), "byteLength": 100,
         "byteStride": 20, "target": 34962},
    ],
    "buffers": [{"byteLength": len(binario)}],
}
# endregion


# region: trozos
def trozo(tipo, datos, relleno):
    datos += relleno * (-len(datos) % 4)
    return struct.pack("<I4s", len(datos), tipo) + datos


texto = json.dumps(descripcion, separators=(",", ":")).encode()
trozos = trozo(b"JSON", texto, b" ") + trozo(b"BIN\0", binario, b"\0")
glb = struct.pack("<4sII", b"glTF", 2, 12 + len(trozos)) + trozos
# endregion

open("casa.glb", "wb").write(glb)
# Uno al que le han cambiado cuatro bytes, los que dicen cuánto mide el JSON.
malo = bytearray(glb)
malo[12:16] = struct.pack("<I", 0xFFFFFFFC)
open("malo.glb", "wb").write(malo)
print(f"casa.glb, {len(glb)} bytes")
