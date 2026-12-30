from palabras import Palabra, con, cuenta


def busca(arbol, *textos, clave=Palabra):
    for texto in textos:
        Palabra.comparadas = 0
        vale = arbol.get(clave(texto))
        print(f"{texto}: {vale}, claves comparadas: {Palabra.comparadas}")


cinco = con("cama", "mesa", "silla", "lámpara", "taza")
busca(cinco, "silla", "taza", "pantalla", "alfombra")
busca(con("mancha", desde=cinco), "mancha")
busca(con("descosido", "limosnador"), "descosido", "limosnador")


class SiempreSiete(Palabra):
    def __hash__(self):
        return 7


todas = ("cama", "mesa", "silla", "lámpara", "taza")
cuenta("si el hash diera siempre 7", con(*todas, clave=SiempreSiete))
busca(con(*todas, clave=SiempreSiete), *todas, clave=SiempreSiete)
