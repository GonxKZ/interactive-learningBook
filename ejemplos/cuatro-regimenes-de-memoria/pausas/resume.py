"""Cuenta las pausas que apunta la JVM y dice cuánto dura la de en medio y cuánto la mayor."""

import re
import sys

pausas = sorted(
    float(ms.replace(",", "."))
    for linea in sys.stdin
    if "Pause" in linea
    for ms in re.findall(r"([0-9.,]+)ms$", linea.strip())
)
print(f"{sys.argv[1]:8}{len(pausas):4} pausas, la de en medio {pausas[len(pausas) // 2]:.2f} ms, la mayor {pausas[-1]:.2f} ms")
