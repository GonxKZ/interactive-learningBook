texto = "a😀"

print("little-endian:", texto.encode("utf-16-le").hex(" ", 2))
print("big-endian:   ", texto.encode("utf-16-be").hex(" ", 2))
print("con marca:    ", texto.encode("utf-16").hex(" ", 2))
