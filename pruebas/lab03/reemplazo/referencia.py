#!/usr/bin/env python3
"""Referencia de reemplazo de páginas con la que se compara el motor de `lab03/reemplazo`.

FIFO, LRU y la óptima no se calculan aquí: las da `paging-policy.py`, el simulador que Remzi y Andrea
Arpaci-Dusseau publican con los ejercicios del capítulo 22 de OSTEP. Se le pasa su ruta y no se guarda en
este repositorio.

El reloj de ese simulador elige marcos al azar en vez de recorrerlos en círculo, y no tiene ni bit de
modificada ni conjunto de trabajo. Esas tres políticas se calculan aquí a partir de lo que dicen OSTEP
(§22.8 y §22.9) y Denning (1968), sin dar los pasos que da el motor: se mira qué página queda elegida
al final de cada vuelta, y el conjunto de trabajo sale directamente de las últimas peticiones.

Escribe una línea por comparación, con los campos separados por «|»:
    política|marcos|ventana|turno|admitidos|programas|resultados|expulsadas|escrituras|memoria|empeora

«empeora» sale en las políticas de OSTEP cuando la misma lista falla más con un marco de más.
"""

from __future__ import annotations

import contextlib
import io
import random
import re
import runpy
import sys

LINEA = re.compile(r"^Access: \d+ +(HIT|MISS).*Replaced:(-|\d+) ", re.MULTILINE)
SEMILLA = 20_261_221

Peticion = tuple[int, bool]
"""La página, con su proceso dentro (proceso × 100 + página), y si es para escribir."""


def con_ostep(simulador: str, politica: str, marcos: int, paginas: list[int]) -> list[tuple[bool, int | None]]:
    """Si cada petición es un acierto y qué página sale, según el simulador de OSTEP."""
    salida = io.StringIO()
    sys.argv = [simulador, "-a", ",".join(map(str, paginas)), "-C", str(marcos), "-p", politica, "-c"]
    with contextlib.redirect_stdout(salida):
        runpy.run_path(simulador, run_name="__main__")
    pasos = LINEA.findall(salida.getvalue())
    assert len(pasos) == len(paginas), salida.getvalue()
    return [(como == "HIT", None if sale == "-" else int(sale)) for como, sale in pasos]


def intercalar(programas: list[list[Peticion]], turno: int, admitidos: int) -> list[Peticion]:
    """Quién pide en cada momento: por turnos, y solo los `admitidos` primeros que no han terminado."""
    colas = [list(enumerate(programa)) for programa in programas]
    orden: list[Peticion] = []
    ultimo = -1
    while any(colas):
        dentro = [i for i, cola in enumerate(colas) if cola][:admitidos]
        detras = [i for i in dentro if i > ultimo]
        ultimo = (detras or dentro)[0]
        for _ in range(turno):
            if colas[ultimo]:
                orden.append(colas[ultimo].pop(0)[1])
    return orden


def con_reloj(marcos: int, peticiones: list[Peticion], mira_la_escritura: bool):
    paginas: list[int] = []
    usada: list[bool] = []
    sucia: list[bool] = []
    mano = 0
    for pagina, escribe in peticiones:
        if pagina in paginas:
            sitio = paginas.index(pagina)
            usada[sitio] = True
            sucia[sitio] = sucia[sitio] or escribe
            yield True, None, False
            continue
        if len(paginas) < marcos:
            paginas.append(pagina)
            usada.append(True)
            sucia.append(escribe)
            yield False, None, False
            continue
        circulo = [(mano + i) % marcos for i in range(marcos)]
        sin_usar = [i for i in circulo if not usada[i]]
        limpias = [i for i in sin_usar if not sucia[i]] if mira_la_escritura else []
        if limpias:
            elegida = limpias[0]
        elif sin_usar:
            elegida = sin_usar[0]
            for i in circulo[: circulo.index(elegida)]:
                usada[i] = False
        else:
            usada = [False] * marcos
            sin_escribir = [i for i in circulo if not sucia[i]] if mira_la_escritura else []
            elegida = (sin_escribir or circulo)[0]
        sale, estaba_sucia = paginas[elegida], sucia[elegida]
        paginas[elegida], usada[elegida], sucia[elegida] = pagina, True, escribe
        mano = (elegida + 1) % marcos
        yield False, sale, estaba_sucia


def con_conjunto_de_trabajo(marcos: int, peticiones: list[Peticion], ventana: int):
    """En memoria solo están las páginas de las últimas `ventana` peticiones de cada proceso.

    Al fallar, el proceso suelta primero lo que ya no es suyo; solo si aun así no hay sitio se echa la página
    que lleva más tiempo sin usarse, sea de quien sea.
    """
    residentes: dict[int, bool] = {}
    pedidas: list[int] = []
    for pagina, escribe in peticiones:
        proceso = pagina // 100
        acierto = pagina in residentes
        pedidas.append(pagina)
        suyas = [una for una in pedidas if una // 100 == proceso][-ventana:]
        guardadas = sum([residentes.pop(una) for una in list(residentes) if una // 100 == proceso and una not in suyas])
        sale = None
        if not acierto and len(residentes) == marcos:
            sale = min(residentes, key=lambda una: len(pedidas) - 1 - pedidas[::-1].index(una))
            guardadas += residentes.pop(sale)
        residentes[pagina] = residentes.get(pagina, False) or escribe
        yield acierto, sale, guardadas, sorted(residentes)


def resumir(marcos: int, peticiones: list[Peticion], pasos) -> tuple[str, str, int, list[int]]:
    """Resultados, expulsadas, escrituras en el disco y lo que queda en memoria."""
    dentro: dict[int, bool] = {}
    escrituras = 0
    for (pagina, escribe), (acierto, sale) in zip(peticiones, pasos, strict=True):
        assert acierto == (pagina in dentro)
        if sale is not None:
            escrituras += dentro.pop(sale)
        dentro[pagina] = dentro.get(pagina, False) or escribe
        assert len(dentro) <= marcos
    resultados = "".join("A" if acierto else "F" for acierto, _ in pasos)
    return resultados, nombres([sale for _, sale in pasos if sale is not None]), escrituras, sorted(dentro)


def nombres(paginas: list[int]) -> str:
    return ",".join(f"{'ABCD'[pagina // 100]}{pagina % 100}" for pagina in paginas)


def comparaciones(simulador: str, cuantas: int):
    azar = random.Random(SEMILLA)
    for _ in range(cuantas):
        procesos = azar.choice([1, 1, 2, 3])
        paginas = azar.randint(3, 8)
        programas = [
            [(100 * p + azar.randrange(paginas), azar.random() < 0.3) for _ in range(azar.randint(12, 30) // procesos)]
            for p in range(procesos)
        ]
        turno, admitidos = azar.randint(1, 4), azar.randint(1, procesos)
        marcos, ventana = azar.randint(1, 5), azar.randint(1, 7)
        peticiones = intercalar(programas, turno, admitidos)
        pedidas = [pagina for pagina, _ in peticiones]
        texto = ";".join(
            f"{'ABCD'[p]}:" + ",".join(f"{pagina % 100}{'w' if escribe else ''}" for pagina, escribe in programa)
            for p, programa in enumerate(programas)
        )
        comun = f"{ventana}|{turno}|{admitidos}|{texto}"
        for politica, suya in (("fifo", "FIFO"), ("lru", "LRU"), ("optima", "OPT")):
            pasos = con_ostep(simulador, suya, marcos, pedidas)
            fallos = sum(not acierto for acierto, _ in pasos)
            con_uno_mas = sum(not acierto for acierto, _ in con_ostep(simulador, suya, marcos + 1, pedidas))
            yield politica, marcos, comun, resumir(marcos, peticiones, pasos), con_uno_mas > fallos
        for politica, mira in (("reloj", False), ("reloj-y-escritura", True)):
            pasos_y_sucias = list(con_reloj(marcos, peticiones, mira))
            resumen = resumir(marcos, peticiones, [(acierto, sale) for acierto, sale, _ in pasos_y_sucias])
            assert resumen[2] == sum(sucia for _, _, sucia in pasos_y_sucias)
            yield politica, marcos, comun, resumen, False
        pasos_ct = list(con_conjunto_de_trabajo(marcos, peticiones, ventana))
        resumen = (
            "".join("A" if acierto else "F" for acierto, *_ in pasos_ct),
            nombres([sale for _, sale, *_ in pasos_ct if sale is not None]),
            sum(guardadas for _, _, guardadas, _ in pasos_ct),
            pasos_ct[-1][3],
        )
        yield "conjunto-de-trabajo", marcos, comun, resumen, False


def principal() -> None:
    simulador, cuantas = sys.argv[1], int(sys.argv[2])
    for politica, marcos, comun, (resultados, expulsadas, escrituras, memoria), empeora in comparaciones(
        simulador, cuantas
    ):
        campos = (politica, marcos, comun, resultados, expulsadas, escrituras, nombres(memoria), "empeora" if empeora else "")
        print("|".join(map(str, campos)))


principal()
