"""Cambia un byte del código de `suma` y guarda la clase en otra carpeta."""
import os, sys
from clase import Clase

carpeta, lugar, byte = sys.argv[1], int(sys.argv[2]), int(sys.argv[3], 16)
datos = bytearray(open("Suma.class", "rb").read())
en, *_ = Clase(bytes(datos)).codigo("suma")
print(f"byte {en + lugar} del archivo: {datos[en + lugar]:02x} por {byte:02x}")
datos[en + lugar] = byte
os.makedirs(carpeta, exist_ok=True)
open(f"{carpeta}/Suma.class", "wb").write(datos)
