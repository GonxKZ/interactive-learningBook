"""El RPCRuntime de quien llama."""

from paquetes import Clase, Paquete

REENVIO = 100      # milisegundos sin noticias antes de repetir
INTENTOS = 4       # veces que se repite antes de rendirse
SONDEO = 4         # el primero, algo más que una ida y vuelta
SONDEO_MAYOR = 300_000


class LlamadaFallida(Exception):
    """No se sabe si el procedimiento se ha ejecutado."""


class Cliente:
    def __init__(self, red, maquina=7, proceso=1, conversacion=1):
        self.red = red
        self.quien = maquina, proceso, conversacion
        self.numero = 0
        self.pendiente = None

    # region: llama
    def llama(self, enlace, procedimiento, datos):
        """Manda la llamada y espera. O devuelve el resultado, o falla."""
        self.numero += 1
        self.pendiente = Paquete(Clase.LLAMADA, False, procedimiento,
                                 *self.quien, self.numero, *enlace, datos)
        self.intentos, self.sondeo = 0, None
        self.respuesta = None
        self.manda(self.pendiente, REENVIO)
        while self.respuesta is None:
            self.red.paso()
        if isinstance(self.respuesta, LlamadaFallida):
            raise self.respuesta
        return self.respuesta

    def manda(self, paquete, espera):
        self.red.manda("cliente", "servidor", paquete)
        self.red.alarma(self, espera, self.vence)

    def recibe(self, paquete, de):
        if (paquete.conversacion, paquete.numero) != (
                self.pendiente.conversacion, self.numero):
            return  # es de una llamada que ya acabó
        if self.respuesta is not None and paquete.clase != Clase.RESULTADO:
            return
        match paquete.clase:
            case Clase.RESULTADO:
                if paquete.pide_acuse:
                    self.red.manda("cliente", de, self.pendiente._replace(
                        clase=Clase.ACUSE, datos=b""))
                if self.respuesta is None:
                    self.respuesta = paquete.datos
                    self.red.alarma(self, None)
            case Clase.ACUSE:  # le ha llegado, y está en ello
                self.intentos = 0
                self.sondeo = min(2 * self.sondeo, SONDEO_MAYOR) \
                    if self.sondeo else SONDEO
                self.red.alarma(self, self.sondeo, self.vence)
            case Clase.RECHAZO:
                self.falla("el servidor ya no es el de antes")
    # endregion

    # region: vence
    def vence(self):
        """Ha pasado el rato sin noticias. Repite, y ahora pide acuse."""
        if self.intentos == INTENTOS:
            return self.falla("no contesta")
        self.intentos += 1
        otra = self.pendiente._replace(pide_acuse=True)
        if self.sondeo:  # ya sabe que llegó: solo pregunta si sigue vivo
            otra = otra._replace(clase=Clase.SONDEO, datos=b"")
        self.manda(otra, REENVIO)
    # endregion

    def falla(self, por_que):
        self.respuesta = LlamadaFallida(por_que)
        self.red.alarma(self, None)
