"""Un servidor web que solo deja que le cambien la configuración."""

import hashlib
import hmac
import json

DE_FIRMAR = b"la tiene quien revisa los cambios"


def firma(texto):
    return hmac.new(DE_FIRMAR, texto.encode(), hashlib.sha256).hexdigest()


# region: receptor
class Receptor:
    def __init__(self):
        self.version, self.conexiones, self.registro = 0, 500, []

    def cambia(self, texto, firmado):
        """Lo único que se le puede pedir."""
        resumen = hashlib.sha256(texto.encode()).hexdigest()[:8]
        motivo = self.no_vale(texto, firmado)
        self.registro.append(f"{resumen} {motivo or 'puesta'}")
        if motivo:
            return
        nueva = json.loads(texto)
        self.version = nueva["version"]
        self.conexiones = nueva["conexiones"]

    def no_vale(self, texto, firmado):
        if not hmac.compare_digest(firma(texto), firmado):
            return "no está firmada"
        nueva = json.loads(texto)
        if nueva["version"] <= self.version:
            return "es antigua"
        if not 1 <= nueva["conexiones"] <= 10_000:
            return "no tiene sentido"
        return None
# endregion


def configuracion(version, conexiones):
    return json.dumps({"version": version, "conexiones": conexiones})


servidor = Receptor()
buenas = [configuracion(1, 500), configuracion(2, 800)]
for buena in buenas:
    servidor.cambia(buena, firma(buena))

# region: ataque
# Han robado la clave con la que se reparte, pero no la de firmar.
servidor.cambia(configuracion(3, 1), "0" * 64)      # una inventada
servidor.cambia(buenas[0], firma(buenas[0]))        # una de hace un mes
# Y un día, quien revisa firma algo sin mirarlo.
mala = configuracion(3, 0)
servidor.cambia(mala, firma(mala))
# endregion

print(*servidor.registro, sep="\n")
print(f"se queda en la {servidor.version}, con {servidor.conexiones}"
      " conexiones")
