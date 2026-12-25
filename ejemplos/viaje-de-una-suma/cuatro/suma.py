import struct

x, z = [], 1
for _ in range(1 << 24):
    z = (z * 1664525 + 1013904223) % 2**32
    x.append((z >> 8) / 2**24)

# region: suma
s = 0.0
for v in x:
    s += v
# endregion
print(f"Python   {s!r:18} {struct.pack('>f', s).hex()}")
