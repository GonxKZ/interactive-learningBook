from zlib import crc32

from trie import VACIO, pone

for palabra in ("descosido", "limosnador"):
    h = crc32(palabra.encode())
    print(f"{palabra:10}", *(f"{h >> 5 * nivel & 31:2}" for nivel in range(8)))

con_una = pone(VACIO, "descosido", 9)
try:
    pone(con_una, "limosnador", 10)
except RecursionError as error:
    print("RecursionError:", error)
