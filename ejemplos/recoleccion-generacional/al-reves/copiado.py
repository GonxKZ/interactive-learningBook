# Suma lo que ha copiado cada recogida: lo que queda en el superviviente más lo que ha pasado a lo viejo.
import re
import sys

registro = sys.stdin.read()
quedan = [int(n) for n in re.findall(r"DefNew: \d+K\(\d+K\)->(\d+)K", registro)]
pasan = [int(b) - int(a) for a, b in re.findall(r"Tenured: (\d+)K\(\d+K\)->(\d+)K", registro)]
print(f"{len(quedan)} recogida{'s' * (len(quedan) > 1)}, {(sum(quedan) + sum(pasan)) / 1024:.0f} MB copiados")
