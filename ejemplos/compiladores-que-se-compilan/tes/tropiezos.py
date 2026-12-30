from tes import T, compila


def prueba(que: str, fuente: T, con: T, aqui: str) -> None:
    try:
        print(f"{que}: {compila(fuente, con, aqui)}")
    except SystemExit as error:
        print(f"{que}: {error}")


viejo = T(de="BCPL", a="A", en="A")
fuente = T(de="BCPL", a="B", en="BCPL")
cruzado = compila(fuente, viejo, aqui="A")
en_la_b = compila(fuente, cruzado, aqui="A")

prueba("copiar el cruzado a B", fuente, cruzado, "B")
prueba("con un compilador de C", fuente, T(de="C", a="A", en="A"), "A")
prueba("un año después, en B", fuente, en_la_b, "B")
prueba("con uno que escribe ARM", T(de="C", a="x86", en="C"), T(de="C", a="ARM", en="x86"), "x86")
