import ctypes, sys

def cuenta(x):
    return ctypes.c_uint32.from_address(id(x)).value

print("None:          ", cuenta(None))
nadas = [None] * 1_000_000
print("un millón más: ", cuenta(None))
print("3 << 30:       ", 3 << 30)

for x in None, True, 0, 256, 257, (), "", "a", int, print:
    print(f"{sys._is_immortal(x)!s:5}  {x!r}")
