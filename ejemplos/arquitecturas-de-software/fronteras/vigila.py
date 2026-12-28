"""Falla si un módulo incluye algo de otro que no sea su cabecera."""
import re, sys
from pathlib import Path

# region: vigila
mal = 0
de_otro = re.compile(r'#include "\.\./(.+?)"')
for archivo in sorted(Path(".").glob("*/*.?pp")):
    for incluye in de_otro.findall(archivo.read_text()):
        otro, cabecera = incluye.split("/")
        if otro != archivo.parent.name and cabecera != f"{otro}.hpp":
            print(f"{archivo} mira dentro de {otro}: {cabecera}")
            mal += 1
sys.exit(mal > 0)
# endregion
