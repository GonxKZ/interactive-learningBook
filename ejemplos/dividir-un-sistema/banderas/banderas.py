"""Un botón que descarga un archivo, con cuatro banderas o con un estado."""
import sys

# region: banderas
def con_banderas(estado, suceso):
    cargando, error, listo, cancelado = estado
    if suceso == "pulsar":
        cargando = True
    elif suceso == "llega":
        cargando, listo = False, True
    elif suceso == "falla":
        cargando, error = False, True
    elif suceso == "cancelar":
        cargando, cancelado = False, True
    return cargando, error, listo, cancelado
# endregion


# region: estado
SIGUIENTE = {
    ("quieto", "pulsar"): "cargando",
    ("cargando", "llega"): "listo",
    ("cargando", "falla"): "error",
    ("cargando", "cancelar"): "quieto",
    ("error", "pulsar"): "cargando",
    ("listo", "pulsar"): "cargando",
}


def con_un_estado(estado, suceso):
    return SIGUIENTE.get((estado, suceso), estado)
# endregion


# region: numero
def con_numero(estado, suceso, de_cual, ultima):
    """Solo se hace caso a la respuesta de la última petición."""
    if suceso in ("llega", "falla") and de_cual != ultima:
        return estado
    return con_un_estado(estado, suceso)
# endregion


# region: sucesos
def posibles(carga, en_camino):
    """Lo que puede pasar ahora. El botón se apaga mientras carga."""
    if carga:
        yield "cancelar", en_camino
    elif en_camino < 2:
        yield "pulsar", en_camino + 1
    if en_camino:  # cancelar no hace volver lo que ya se ha pedido
        yield "llega", en_camino - 1
        yield "falla", en_camino - 1
# endregion


# region: alcanzar
def alcanzar(inicial, paso, carga):
    """Todos los estados a los que se llega, con el camino más corto."""
    como, vistos = {inicial: []}, {(inicial, 0)}
    pendientes = [(inicial, 0, [])]
    for estado, en_camino, camino in pendientes:
        for suceso, quedan in posibles(carga(estado), en_camino):
            nuevo = paso(estado, suceso)
            if (nuevo, quedan) not in vistos:
                vistos.add((nuevo, quedan))
                pendientes.append((nuevo, quedan, camino + [suceso]))
                como.setdefault(nuevo, camino + [suceso])
    return como
# endregion


NOMBRES = ["cargando", "error", "listo", "cancelado"]


def en_palabras(banderas):
    puestas = [n for n, b in zip(NOMBRES, banderas) if b]
    return ", ".join(puestas) or "ninguna"


def contar(titulo, como, nombre):
    print(f"{titulo}: {len(como)}")
    for estado, camino in como.items():
        print(f"  {nombre(estado):38}{', '.join(camino)}".rstrip())


# region: viejas
def respuesta_vieja(paso):
    """Cómo se llega a «listo» con la respuesta de otra petición."""
    pendientes = [("quieto", 0, (), ())]
    for estado, ultima, en_camino, camino in pendientes:
        if len(camino) == 6:
            return "ninguna"
        if estado == "cargando":
            nuevo, hecho = paso(estado, "cancelar", None, ultima), ("cancelar",)
            pendientes.append((nuevo, ultima, en_camino, camino + hecho))
        else:
            otra = ultima + 1
            pendientes.append((paso(estado, "pulsar", None, otra), otra,
                               en_camino + (otra,), camino + ("pulsar",)))
        for cual in en_camino:
            nuevo = paso(estado, "llega", cual, ultima)
            hecho = camino + (f"llega la {cual}",)
            if nuevo == "listo" and estado == "cargando" and cual != ultima:
                return ", ".join(hecho)
            quedan = tuple(c for c in en_camino if c != cual)
            pendientes.append((nuevo, ultima, quedan, hecho))
# endregion


if sys.argv[1:] == ["tarde"]:
    sin_numero = respuesta_vieja(lambda e, s, *_: con_un_estado(e, s))
    print(f"sin número    {sin_numero}")
    print(f"con número    {respuesta_vieja(con_numero)}")
else:
    banderas = alcanzar((False,) * 4, con_banderas, lambda e: e[0])
    contar("con cuatro banderas", banderas, en_palabras)
    uno = alcanzar("quieto", con_un_estado, lambda e: e == "cargando")
    contar("con un estado", uno, str)
