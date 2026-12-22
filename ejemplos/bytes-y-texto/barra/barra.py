letra = "ソ"

for juego in ("shift_jis", "utf-8"):
    guardada = letra.encode(juego)
    print(juego, guardada.hex(" "), "¿hay una barra?", "sí" if b"\\" in guardada else "no")
