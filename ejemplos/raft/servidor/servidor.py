"""Un servidor de Raft. No tiene reloj ni red. Le llega una petición y
devuelve la respuesta."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Entrada:
    mandato: int
    orden: str


class Servidor:
    def __init__(self, nombre, registro=(), mandato=0):
        self.nombre, self.papel = nombre, "seguidor"
        # Esto tiene que estar en el disco antes de contestar.
        self.mandato, self.voto = mandato, None
        self.registro = list(registro)  # la entrada 1 va en registro[0]
        # Y esto se puede perder.
        self.confirmado = 0

    def ultima(self):
        """El mandato de su última entrada, y en qué posición está."""
        if not self.registro:
            return 0, 0
        return self.registro[-1].mandato, len(self.registro)

    # region: mandato
    def se_entera(self, mandato):
        """Quien ve un mandato mayor que el suyo deja de mandar."""
        if mandato > self.mandato:
            self.mandato, self.voto = mandato, None
            self.papel = "seguidor"
    # endregion

    # region: votar
    def pide_el_voto(self, mandato, candidato, ultima):
        """`RequestVote`. `ultima` es la última entrada del candidato, su
        mandato y su posición."""
        self.se_entera(mandato)
        vota = (mandato == self.mandato
                and self.voto in (None, candidato)
                and ultima >= self.ultima())
        if vota:
            self.voto = candidato
        return self.mandato, vota
    # endregion

    # region: anadir
    def anade(self, mandato, previa, entradas, confirmado):
        """`AppendEntries`. `previa` es la entrada que va justo delante de
        las nuevas, su mandato y su posición."""
        self.se_entera(mandato)
        if mandato < self.mandato:
            return self.mandato, False      # es de un líder que ya no manda
        self.papel = "seguidor"
        if not self.tiene(previa):
            return self.mandato, False
        _, donde = previa
        for sitio, nueva in enumerate(entradas, donde):
            if self.registro[sitio:sitio + 1] != [nueva]:
                self.registro[sitio:] = [nueva]     # borra lo que hubiera
        self.confirmado = max(self.confirmado,
                              min(confirmado, donde + len(entradas)))
        return self.mandato, True

    def tiene(self, entrada):
        mandato, donde = entrada
        if donde == 0:
            return True                     # antes de la primera no hay nada
        return (donde <= len(self.registro)
                and self.registro[donde - 1].mandato == mandato)
    # endregion
