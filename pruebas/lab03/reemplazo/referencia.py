#!/usr/bin/env python3
"""Referencia independiente de reemplazo de páginas para contrastar lab03/reemplazo.

Implementa desde cero FIFO, LRU, óptima (Belady), reloj, reloj con bit de modificada y conjunto
de trabajo (Denning, 1968), ejecuta las trazas publicadas de OSTEP cap. 22 y 2.000 trazas
pseudoaleatorias con semilla fija, y verifica la propiedad de pila y el teorema de Belady.
"""

from __future__ import annotations

import json
import platform
import random
import sys
from typing import Any


def simular(
    politica: str,
    marcos: int,
    traza: list[dict[str, Any]],
    ventana: int = 4,
) -> dict[str, Any]:
    # Cada ranura guarda: (pagina, cargada_en, usada_en, uso, sucia)
    ranuras: list[list[Any] | None] = [None] * marcos
    manecilla = 0
    fallos = 0
    aciertos = 0
    escrituras_disco = 0
    patron: list[str] = []

    for paso, pet in enumerate(traza, start=1):
        pag = int(pet["pagina"])
        esc = bool(pet.get("escritura", False))

        pos = next((i for i, r in enumerate(ranuras) if r is not None and r[0] == pag), -1)
        if pos >= 0:
            aciertos += 1
            patron.append("A")
            slot = ranuras[pos]
            assert slot is not None
            slot[2] = paso
            slot[3] = True
            if esc:
                slot[4] = True
        else:
            fallos += 1
            patron.append("F")
            libre = next((i for i, r in enumerate(ranuras) if r is None), -1)
            if libre >= 0:
                ranuras[libre] = [pag, paso, paso, True, esc]
            else:
                victima = elegir_victima(politica, ranuras, manecilla, traza, paso)
                victima_idx, manecilla = victima
                saliente = ranuras[victima_idx]
                assert saliente is not None
                if saliente[4]:
                    escrituras_disco += 1
                ranuras[victima_idx] = [pag, paso, paso, True, esc]

        if politica == "conjunto-de-trabajo":
            limite = paso - ventana
            for i, r in enumerate(ranuras):
                if r is not None and r[2] <= limite:
                    if r[4]:
                        escrituras_disco += 1
                    ranuras[i] = None

    en_memoria = sorted(r[0] for r in ranuras if r is not None)
    return {
        "fallos": fallos,
        "aciertos": aciertos,
        "escriturasEnDisco": escrituras_disco,
        "patron": "".join(patron),
        "enMemoria": en_memoria,
    }


def elegir_victima(
    politica: str,
    ranuras: list[list[Any] | None],
    manecilla: int,
    traza: list[dict[str, Any]],
    paso: int,
) -> tuple[int, int]:
    total = len(ranuras)
    if politica == "fifo":
        idx = min(range(total), key=lambda i: ranuras[i][1])  # type: ignore[index]
        return idx, manecilla
    if politica in ("lru", "conjunto-de-trabajo"):
        idx = min(range(total), key=lambda i: ranuras[i][2])  # type: ignore[index]
        return idx, manecilla
    if politica == "optima":
        futuro = [int(p["pagina"]) for p in traza[paso:]]

        def clave(i: int) -> tuple[float, int]:
            slot = ranuras[i]
            assert slot is not None
            try:
                dist = float(futuro.index(slot[0]))
            except ValueError:
                dist = float("inf")
            return (dist, slot[1])

        idx = max(range(total), key=clave)
        return idx, manecilla
    if politica == "reloj":
        while True:
            slot = ranuras[manecilla]
            assert slot is not None
            if not slot[3]:
                return manecilla, (manecilla + 1) % total
            slot[3] = False
            manecilla = (manecilla + 1) % total
    if politica == "reloj-y-escritura":
        vuelta = 1
        while True:
            busca_limpia = (vuelta % 2) == 1
            for _ in range(total):
                slot = ranuras[manecilla]
                assert slot is not None
                if not slot[3] and (slot[4] != busca_limpia):
                    return manecilla, (manecilla + 1) % total
                if not busca_limpia:
                    slot[3] = False
                manecilla = (manecilla + 1) % total
            vuelta += 1
    raise ValueError(f"Política desconocida: {politica}")


def main() -> None:
    semilla = 20260303
    rng = random.Random(semilla)

    publicadas = [
        {
            "nombre": "ostep-fig-22.1-optima",
            "fuente": "03-libro-2023-ostep-22-vm-beyondphys-policy (§22.2, fig. 22.1)",
            "politica": "optima",
            "marcos": 3,
            "traza": [{"pagina": p} for p in [0, 1, 2, 0, 1, 3, 0, 3, 1, 2, 1]],
        },
        {
            "nombre": "ostep-fig-22.2-fifo",
            "fuente": "03-libro-2023-ostep-22-vm-beyondphys-policy (§22.3, fig. 22.2)",
            "politica": "fifo",
            "marcos": 3,
            "traza": [{"pagina": p} for p in [0, 1, 2, 0, 1, 3, 0, 3, 1, 2, 1]],
        },
        {
            "nombre": "ostep-fig-22.5-lru",
            "fuente": "03-libro-2023-ostep-22-vm-beyondphys-policy (§22.5, fig. 22.5)",
            "politica": "lru",
            "marcos": 3,
            "traza": [{"pagina": p} for p in [0, 1, 2, 0, 1, 3, 0, 3, 1, 2, 1]],
        },
        {
            "nombre": "belady-fifo-3-marcos",
            "fuente": "03-guia_curso-2023-ostep-hw-vm-beyondphys-policy (Belady 1969, C=3)",
            "politica": "fifo",
            "marcos": 3,
            "traza": [{"pagina": p} for p in [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]],
        },
        {
            "nombre": "belady-fifo-4-marcos",
            "fuente": "03-guia_curso-2023-ostep-hw-vm-beyondphys-policy (Belady 1969, C=4)",
            "politica": "fifo",
            "marcos": 4,
            "traza": [{"pagina": p} for p in [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]],
        },
        {
            "nombre": "ostep-hw-seed-10",
            "fuente": "03-guia_curso-2023-ostep-hw-vm-beyondphys-policy (ejemplo -s 10 -n 3)",
            "politica": "fifo",
            "marcos": 3,
            "traza": [{"pagina": p} for p in [5, 4, 5]],
        },
    ]

    def codificar(traza: list[dict[str, Any]]) -> str:
        return ",".join(f"{p['pagina']}w" if p.get("escritura") else str(p["pagina"]) for p in traza)

    casos_publicados = []
    for caso in publicadas:
        res = simular(caso["politica"], caso["marcos"], caso["traza"])
        casos_publicados.append(
            {
                "nombre": caso["nombre"],
                "fuente": caso["fuente"],
                "politica": caso["politica"],
                "marcos": caso["marcos"],
                "traza": codificar(caso["traza"]),
                "esperado": res,
            }
        )

    politicas = ["fifo", "lru", "optima", "reloj", "reloj-y-escritura", "conjunto-de-trabajo"]
    muestras_guardadas = []
    total_casos = 0
    violaciones_pila_lru = 0
    violaciones_pila_opt = 0
    anomalias_fifo = 0
    violaciones_belady = 0

    for idx in range(2000):
        longitud = rng.randint(8, 30)
        max_pag = rng.randint(4, 10)
        traza = [
            {"pagina": rng.randint(0, max_pag), "escritura": rng.random() < 0.3}
            for _ in range(longitud)
        ]
        marcos_bajo = rng.randint(1, 5)
        marcos_alto = marcos_bajo + 1
        ventana = rng.randint(2, 6)

        f_lru_b = simular("lru", marcos_bajo, traza)["fallos"]
        f_lru_a = simular("lru", marcos_alto, traza)["fallos"]
        if f_lru_a > f_lru_b:
            violaciones_pila_lru += 1

        f_opt_b = simular("optima", marcos_bajo, traza)["fallos"]
        f_opt_a = simular("optima", marcos_alto, traza)["fallos"]
        if f_opt_a > f_opt_b:
            violaciones_pila_opt += 1

        f_fifo_b = simular("fifo", marcos_bajo, traza)["fallos"]
        f_fifo_a = simular("fifo", marcos_alto, traza)["fallos"]
        if f_fifo_a > f_fifo_b:
            anomalias_fifo += 1

        for pol in politicas:
            res = simular(pol, marcos_bajo, traza, ventana=ventana)
            total_casos += 1
            if pol != "conjunto-de-trabajo" and f_opt_b > res["fallos"]:
                violaciones_belady += 1
            if idx < 100:
                muestras_guardadas.append(
                    {
                        "politica": pol,
                        "marcos": marcos_bajo,
                        "ventana": ventana,
                        "traza": codificar(traza),
                        "esperado": res,
                    }
                )

    salida = {
        "herramienta": f"CPython {platform.python_version()}",
        "semilla": semilla,
        "resumen": {
            "trazasAleatorias": 2000,
            "combinacionesEvaluadas": total_casos,
            "muestrasParaCI": len(muestras_guardadas),
            "violacionesPilaLru": violaciones_pila_lru,
            "violacionesPilaOptima": violaciones_pila_opt,
            "anomaliasBeladyEnFifo": anomalias_fifo,
            "violacionesOptimalidadBelady": violaciones_belady,
        },
        "publicadas": casos_publicados,
        "muestras": muestras_guardadas,
    }
    json.dump(salida, sys.stdout, ensure_ascii=False, indent=2)
    sys.stdout.write("\n")


if __name__ == "__main__":
    main()
