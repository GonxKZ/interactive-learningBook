"""Una página que vuelve a usar las ranuras de lo que se ha borrado."""

from pagina import CABECERA, RANURA, NoCabe, Pagina


# region: reutiliza
class QueReutiliza(Pagina):
    def mete(self, registro):
        cuantas, tope = self.cabecera()
        borradas = [i for i in range(cuantas) if self.ranura(i)[1] == 0]
        if not borradas:
            return super().mete(registro)
        empieza = tope - len(registro)
        if empieza < CABECERA + RANURA * cuantas:
            raise NoCabe
        self.bytes[empieza:tope] = registro
        self.ranura(borradas[0], empieza, len(registro))
        self.cabecera(cuantas, empieza)
        return borradas[0]
# endregion


for clase in Pagina, QueReutiliza:
    pagina, veces = clase(), 0
    try:
        while veces < 10_000:
            pagina.borra(pagina.mete(b"EX3520;4D;Ana Gil"))
            pagina.compacta()
            veces += 1
    except NoCabe:
        pass
    print(f"{clase.__name__:14}{veces:6} veces,"
          f" y acaba con {pagina.cabecera()[0]} ranuras")

# region: indice
pagina = QueReutiliza()
indice = {quien: pagina.mete(f"EX3520;{quien}".encode())
          for quien in ("Ana Gil", "Bea Molina", "Teo Zamora")}
pagina.borra(indice["Bea Molina"])          # y el índice no se entera
pagina.mete(b"EX1044;Irene Lara")
print("Bea Molina:", pagina.saca(indice["Bea Molina"]).decode())
# endregion
