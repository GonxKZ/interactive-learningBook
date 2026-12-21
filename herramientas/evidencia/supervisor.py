"""Supervisor de un paso, dentro del aislamiento: ejecuta la orden y cuenta con exactitud cómo acabó.

Desde fuera, bubblewrap convierte la muerte por una señal en el código 128 + n; desde aquí dentro
se ve la señal de verdad. El informe sale en JSON por el descriptor 3, que la orden no hereda.
"""

import json
import os
import signal
import sys


def senal(numero: int) -> str:
    try:
        return signal.Signals(numero).name
    except ValueError:
        return f"SIG{numero}"


def muertes_por_memoria(eventos: str | None) -> int | None:
    if not eventos:
        return None
    try:
        with open(eventos, encoding="ascii") as archivo:
            for linea in archivo:
                clave, _, valor = linea.partition(" ")
                if clave == "oom_kill":
                    return int(valor)
    except OSError:
        return None
    return None


def main() -> None:
    orden = sys.argv[1]
    eventos = os.environ.pop("ESTRATOS_EVENTOS_DE_MEMORIA", None)
    informe = os.fdopen(3, "w", encoding="utf-8")
    antes = muertes_por_memoria(eventos)
    hijo = os.posix_spawn(
        "/bin/bash",
        ["bash", "-c", orden],
        dict(os.environ),
        file_actions=[(os.POSIX_SPAWN_CLOSE, 3)],
    )
    _, estado, uso = os.wait4(hijo, 0)
    despues = muertes_por_memoria(eventos)
    resultado = {
        "codigo": os.waitstatus_to_exitcode(estado) if os.WIFEXITED(estado) else None,
        "senal": senal(os.WTERMSIG(estado)) if os.WIFSIGNALED(estado) else None,
        "sinMemoria": antes is not None and despues is not None and despues > antes,
        "memoriaMaximaKiB": uso.ru_maxrss,
        "segundosDeProcesador": round(uso.ru_utime + uso.ru_stime, 3),
    }
    json.dump(resultado, informe)
    informe.close()


main()
