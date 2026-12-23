import sys

for nombre, s in [
    ("1000 aes", "a" * 1000),
    ("1000 eñes", "ñ" * 1000),
    ("1000 euros", "€" * 1000),
    ("999 aes y una clave", "a" * 999 + "𝄞"),
]:
    print(f"{nombre:20} len {len(s)}  {sys.getsizeof(s)} bytes")
