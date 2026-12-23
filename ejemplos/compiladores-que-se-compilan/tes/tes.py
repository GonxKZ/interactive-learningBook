from typing import NamedTuple


# region: compila
class T(NamedTuple):
    de: str  # el lenguaje que lee
    a: str  # el que escribe
    en: str  # en el que está escrito él


def compila(fuente: T, con: T, aqui: str) -> T:
    if con.en != aqui:
        raise SystemExit(f"en {aqui} no se puede ejecutar algo escrito en {con.en}")
    if fuente.en != con.de:
        raise SystemExit(f"no encajan, uno está en {fuente.en} y el otro lee {con.de}")
    return fuente._replace(en=con.a)
# endregion
