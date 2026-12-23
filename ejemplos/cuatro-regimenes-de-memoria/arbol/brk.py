"""Lee las llamadas a brk que ha apuntado strace y cuenta las que bajan el final del montón."""

import re
import sys
from itertools import pairwise

finales = [int(m[1], 16) for m in re.finditer(r"= (0x[0-9a-f]+)", sys.stdin.read())]
bajadas = [antes - despues for antes, despues in pairwise(finales) if despues < antes]
print(f"{len(finales)} llamadas, {len(bajadas)} para bajar, {bajadas.count(128 * 1024)} de ellas 128 KiB justos")
