"""Una copia de PBFT para una sola posición de la lista. Los mensajes van
firmados, y aquí la firma es el nombre de quien lo manda."""

from typing import NamedTuple


class Mensaje(NamedTuple):
    tipo: str
    vista: int
    orden: str
    quien: int
    prueba: tuple = ()


class Reglas(NamedTuple):
    copias: int = 4
    hacen_falta: int = 3        # 2f + 1, y f = 1
    con_confirmacion: bool = True
    con_pruebas: bool = True


def elegida(cambios):
    """De lo que alguien traía preparado, lo de la vista más alta."""
    traen = [cambio.prueba[0] for cambio in cambios if cambio.prueba]
    return max(traen, key=lambda uno: uno.vista).orden if traen else None


class Replica:
    def __init__(self, yo, reglas):
        self.yo, self.reglas = yo, reglas
        self.vista, self.oido = 0, {}       # en el orden en que llega
        self.aceptada = {}          # lo que propuso el primario, por vista
        self.preparada = ()         # con los mensajes que lo demuestran
        self.hechas = []

    def primario(self, vista):
        return vista % self.reglas.copias

    def manda(self, tipo, orden="", prueba=()):
        mensaje = Mensaje(tipo, self.vista, orden, self.yo, prueba)
        self.oido[mensaje] = True
        return [mensaje]

    def iguales(self, tipo, orden=None):
        """Los de este tipo en esta vista, uno por copia."""
        return tuple({uno.quien: uno for uno in self.oido
                      if uno.tipo == tipo and uno.vista == self.vista
                      and orden in (None, uno.orden)}.values())

    # region: propuesta
    def recibe(self, mensaje):
        self.oido[mensaje] = True
        manda = []
        if mensaje.tipo == "propone" and self.la_acepta(mensaje):
            self.vista = mensaje.vista
            self.aceptada[self.vista] = mensaje
            if self.primario(self.vista) != self.yo:
                manda += self.manda("prepara", mensaje.orden)
        return manda + self.avanza()

    def la_acepta(self, propuesta):
        """La primera de su vista, y que siga con lo que ya hubiera."""
        if (propuesta.vista < self.vista
                or propuesta.vista in self.aceptada
                or propuesta.quien != self.primario(propuesta.vista)):
            return False
        if propuesta.vista == 0:
            return True
        cambios = {uno.quien: uno for uno in propuesta.prueba
                   if uno.vista == propuesta.vista and self.demuestra(uno)}
        return (len(cambios) >= self.reglas.hacen_falta
                and elegida(cambios.values()) in (None, propuesta.orden))
    # endregion

    # region: demuestra
    def demuestra(self, cambio):
        """Si lo que dice que tenía preparado lo firman bastantes más."""
        if not cambio.prueba or not self.reglas.con_pruebas:
            return True
        propuesta, *preparan = cambio.prueba
        firman = {uno.quien for uno in preparan
                  if uno[:3] == ("prepara", *propuesta[1:3])}
        return (propuesta.quien == self.primario(propuesta.vista)
                and len(firman | {propuesta.quien})
                >= self.reglas.hacen_falta)
    # endregion

    # region: avanza
    def avanza(self):
        manda, faltan = [], self.reglas.hacen_falta
        propuesta = self.aceptada.get(self.vista)
        if propuesta:
            orden = propuesta.orden
            preparan = [uno for uno in self.iguales("prepara", orden)
                        if uno.quien != propuesta.quien]
            confirman = self.iguales("confirma", orden)
            if len(preparan) + 1 >= faltan:     # y la del primario
                if self.yo not in {uno.quien for uno in confirman}:
                    self.preparada = (propuesta._replace(prueba=()),
                                      *preparan)
                    manda += self.manda("confirma", orden)
                    confirman = self.iguales("confirma", orden)
                if (len(confirman) >= faltan
                        or not self.reglas.con_confirmacion):
                    if orden not in self.hechas:
                        self.hechas.append(orden)
        elif self.primario(self.vista) == self.yo and self.vista:
            cambios = tuple(filter(self.demuestra, self.iguales("cambia")))
            if len(cambios) >= faltan:
                manda += self.manda("propone", elegida(cambios) or "B",
                                    cambios)
                self.aceptada[self.vista] = manda[-1]
        return manda
    # endregion

    # region: se-cansa
    def se_cansa(self):
        """Se le acaba el plazo. Pasa a la vista siguiente y cuenta lo que
        tenía preparado."""
        self.vista += 1
        return self.manda("cambia", prueba=self.preparada) + self.avanza()
    # endregion
