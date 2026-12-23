"""Lanza cada programa enfermo y lo mira durante dos segundos desde
fuera, sin tocarlo. De cada hilo dice qué parte del tiempo ha estado en
un procesador, qué parte esperando que le dieran uno y qué parte
dormido, sin pedir ninguno."""
import subprocess
import time
from pathlib import Path


# region: mira
def reparto(proceso, segundos=2):
    # El principal, que se llama como el proceso, solo espera a los demás.
    hilos = [h for h in Path(f"/proc/{proceso}/task").iterdir()
             if h.name != str(proceso)]

    def cuentas():
        """Nanosegundos en marcha y en la cola, hasta ahora."""
        return [[int(n) for n in (h / "schedstat").read_text().split()[:2]]
                for h in hilos]

    antes, empieza = cuentas(), time.monotonic_ns()
    time.sleep(segundos)
    ahora, pasa = cuentas(), time.monotonic_ns() - empieza
    marcha, cola = (sum(b[c] - a[c] for a, b in zip(antes, ahora))
                    / len(hilos) / pasa for c in (0, 1))
    return len(hilos), marcha, cola, max(0, 1 - marcha - cola)
# endregion


if __name__ == "__main__":
    print(f"{'':14}{'hilos':>6}{'en marcha':>11}{'en la cola':>12}"
          f"{'dormidos':>10}")
    for cual in ("interbloqueo", "bloqueo-vivo", "un-cerrojo",
                 "demasiados"):
        programa = subprocess.Popen(["./enfermo", cual])
        time.sleep(0.5)
        hilos, marcha, cola, duermen = reparto(programa.pid)
        programa.kill()
        programa.wait()
        print(f"{cual:14}{hilos:>6}{marcha:>9.0%} %{cola:>10.0%} %"
              f"{duermen:>8.0%} %".replace("% %", " %"))
