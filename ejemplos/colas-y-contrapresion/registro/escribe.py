"""Veinte mensajes, en qué archivos caen y cómo se encuentra uno."""

from registro import llena

particion, sitios = llena("ventas-0")
print("los sitios:", *sitios[:8], "…")
for primero in particion.primeros:
    archivo = particion.archivo(primero)
    print(f"{archivo}  {archivo.stat().st_size} bytes")
print("en memoria:", particion.primeros)

print(f"\ndame desde el {sitios[14]}")
mensajes, siguiente = particion.lee(sitios[14], como_mucho=70)
for sitio, texto in mensajes:
    print(f"  {sitio}  {texto}")
print(f"  el siguiente, el {siguiente}")
