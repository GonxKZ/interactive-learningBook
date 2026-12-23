"""Cinco copias, y la que propone es una traidora. A dos les dice una cosa
y a las otras dos, otra."""

from replica import Mensaje, Reglas, Replica


# region: engana
def engana(hacen_falta):
    reglas = Reglas(copias=5, hacen_falta=hacen_falta)
    leales = [Replica(n, reglas) for n in range(1, 5)]
    for orden, pareja in ("A", leales[:2]), ("B", leales[2:]):
        correo = [Mensaje(tipo, 0, orden, 0) for tipo in
                  ("propone", "prepara", "confirma")]
        for mensaje in correo:              # la lista crece mientras tanto
            for una in pareja:
                if una.yo != mensaje.quien:
                    correo += una.recibe(mensaje)
    return leales
# endregion


for hacen_falta in 3, 4:
    print(f"si hacen falta {hacen_falta} de 5")
    for una in engana(hacen_falta):
        print(f"  C{una.yo}  aplica {''.join(una.hechas) or 'nada'}")
