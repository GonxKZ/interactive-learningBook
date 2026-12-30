"""Lo que hace CPython con los mismos casos que el motor.

    cpython.py escribir   cada punto de 0 a 0x10FFFF en UTF-8, UTF-16 y Latin-1, o «-» si no se puede
    cpython.py leer       una línea por caso, «codificación bytes», y lo que se saca de ellos

Un trozo ilegible se escribe `!desde-hasta` y la inicial de la razón que da CPython.
"""

import sys

RAZONES = {
    "invalid start byte": "p",
    "invalid continuation byte": "s",
    "unexpected end of data": "f",
    "truncated data": "f",
    "illegal encoding": "u",
    "illegal UTF-16 surrogate": "u",
}


def escribir() -> None:
    def con(punto: int, codificacion: str) -> str:
        try:
            return chr(punto).encode(codificacion).hex()
        except UnicodeEncodeError:
            return "-"

    for punto in range(0x110000):
        print(con(punto, "utf-8"), con(punto, "utf-16-le"), con(punto, "latin-1"))


def leer() -> None:
    for linea in sys.stdin:
        codificacion, _, escritos = linea.strip().partition(" ")
        datos = bytes.fromhex(escritos)
        trozos: list[str] = []
        texto = ""
        donde = 0
        while True:
            try:
                bien = datos[donde:].decode(codificacion)
            except UnicodeDecodeError as error:
                bien = datos[donde : donde + error.start].decode(codificacion)
                texto += bien + "\ufffd"
                trozos += [f"{ord(letra):x}" for letra in bien]
                trozos.append(f"!{donde + error.start}-{donde + error.end}{RAZONES[error.reason]}")
                donde += error.end
            else:
                texto += bien
                trozos += [f"{ord(letra):x}" for letra in bien]
                break
        # Seguir detrás de cada error tiene que dar lo mismo que pedirle que ponga la marca y siga él.
        if texto != datos.decode(codificacion, "replace"):
            raise SystemExit(f"CPython no coincide consigo mismo en {linea!r}")
        print(" ".join(trozos))


{"escribir": escribir, "leer": leer}[sys.argv[1]]()
