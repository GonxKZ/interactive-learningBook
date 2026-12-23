"""El RPCRuntime de quien contesta."""

from paquetes import Clase

REENVIO = 150      # milisegundos sin noticias antes de repetir
OLVIDO = 300_000   # cinco minutos sin saber de alguien


class Servidor:
    def __init__(self, red, reloj, tarda=0, con_tabla=True, comprueba=True):
        self.red, self.tarda = red, tarda
        self.con_tabla, self.comprueba = con_tabla, comprueba
        self.exportado = []         # (nombre, identificador, despacho)
        self.siguiente = reloj      # arranca en un reloj: nunca se repite
        self.ultimas = {}           # actividad → su última llamada

    # region: enlace
    def exporta(self, nombre, despacho):
        self.exportado.append((nombre, self.siguiente, despacho))
        self.siguiente += 1

    def importa(self, nombre):
        """Lo que hay que saber para llamar: la fila y su identificador."""
        for indice, (otro, identificador, _) in enumerate(self.exportado):
            if otro == nombre:
                return indice, identificador
        raise LookupError(nombre)
    # endregion

    # region: recibe
    def recibe(self, paquete, de):
        actividad = paquete.maquina, paquete.proceso
        cual = paquete.conversacion, paquete.numero
        ultima = self.ultimas.get(actividad)
        if paquete.clase == Clase.ACUSE:
            if ultima and ultima["cual"] == cual:
                ultima["resultado"] = None  # basta con el número
                self.red.alarma(ultima["alarma"], OLVIDO, ultima["olvida"])
        elif self.con_tabla and ultima and cual < ultima["cual"]:
            pass  # viene de muy atrás
        elif self.con_tabla and ultima and cual == ultima["cual"]:
            self.repite(ultima, de)
        elif paquete.clase == Clase.LLAMADA:
            self.empieza(actividad, cual, paquete, de)

    def repite(self, ultima, de):
        """Ya la había recibido. No la ejecuta otra vez."""
        self.red.manda("servidor", de, ultima["resultado"] or ultima["acuse"])
    # endregion

    # region: empieza
    def empieza(self, actividad, cual, paquete, de):
        nombre, identificador, despacho = self.exportado[paquete.indice]
        vuelta = paquete._replace(pide_acuse=False, datos=b"")
        if self.comprueba and paquete.identificador != identificador:
            self.red.manda("servidor", de, vuelta._replace(clase=Clase.RECHAZO))
            return
        if actividad in self.ultimas:  # con esta confirma el resultado de antes
            self.red.alarma(self.ultimas[actividad]["alarma"], None)
        ultima = {"cual": cual, "resultado": None, "alarma": object(),
                  "acuse": vuelta._replace(clase=Clase.ACUSE),
                  "olvida": lambda: self.ultimas.pop(actividad)}
        self.ultimas[actividad] = ultima
        if paquete.pide_acuse and self.tarda:
            self.red.manda("servidor", de, ultima["acuse"])
        datos = despacho(paquete.procedimiento, paquete.datos)
        resultado = vuelta._replace(clase=Clase.RESULTADO, datos=datos)
        self.red.alarma(ultima["alarma"], self.tarda,
                        lambda: self.acaba(ultima, resultado, de))

    def acaba(self, ultima, resultado, de, veces=0):
        self.red.manda("servidor", de, resultado)
        ultima["resultado"] = resultado
        if veces < 4:  # si no llega otra llamada, pedirá que se lo confirmen
            otro = resultado._replace(pide_acuse=True)
            self.red.alarma(ultima["alarma"], REENVIO, lambda: self.acaba(
                ultima, otro, de, veces + 1))
        else:
            self.red.alarma(ultima["alarma"], OLVIDO, ultima["olvida"])
    # endregion

    def se_apaga(self):
        for ultima in self.ultimas.values():
            self.red.alarma(ultima["alarma"], None)
