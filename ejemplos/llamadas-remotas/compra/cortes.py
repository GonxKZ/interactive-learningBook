"""El servidor se muere en cualquier paso, y el cliente vuelve a pedirlo."""

from tienda import Corte, Tienda


# region: aparte
class ApuntaPrimero(Tienda):
    def compra(self, cliente, identificador, nombre):
        antes = self.busca(cliente, identificador)
        if antes:
            return self.entrada(antes[1])
        self.paso()
        with self.todo_o_nada():
            self.apunta(cliente, identificador, "", None)
        self.paso()
        with self.todo_o_nada():
            butaca = self.vende(nombre)
            self.base.execute(
                "UPDATE peticiones SET butaca = ? WHERE identificador = ?",
                (butaca, identificador))
        self.paso()
        return self.entrada(butaca)


class VendePrimero(Tienda):
    def compra(self, cliente, identificador, nombre):
        antes = self.busca(cliente, identificador)
        if antes:
            return self.entrada(antes[1])
        self.paso()
        with self.todo_o_nada():
            butaca = self.vende(nombre)
        self.paso()
        with self.todo_o_nada():
            self.apunta(cliente, identificador, "", butaca)
        self.paso()
        return self.entrada(butaca)
# endregion


class SinIdentificador(Tienda):
    def compra(self, cliente, identificador, nombre):
        self.paso()
        with self.todo_o_nada():
            butaca = self.vende(nombre)
        self.paso()
        return self.entrada(butaca)


# region: insiste
def insiste(tienda, muere_en):
    """Pide una entrada, y si no contestan la vuelve a pedir igual."""
    tienda.muere_en = muere_en
    while True:
        try:
            return tienda.compra("web", "7f3a", "ana")
        except Corte:
            pass
# endregion


for manera, titulo in ((SinIdentificador, "sin identificador"),
                       (ApuntaPrimero, "se apunta y después se vende"),
                       (VendePrimero, "se vende y después se apunta"),
                       (Tienda, "las dos cosas a la vez")):
    print(titulo)
    muere_en = 1
    while True:
        tienda = manera()
        contesta = insiste(tienda, muere_en)
        if tienda.pasos < muere_en:
            break
        print(f"  muere en el paso {muere_en}: {tienda.vendidas()} vendidas,"
              f" y contesta {contesta}")
        muere_en += 1
