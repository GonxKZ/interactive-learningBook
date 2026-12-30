"""Pide un módulo cuatro veces, y dice si Python lo ha traducido o ha usado lo que tenía guardado."""
import os
import pathlib
import subprocess
import sys

modulo = pathlib.Path("suma.py")


def pide(cuando):
    sin_tope = {k: v for k, v in os.environ.items() if k != "PYTHONDONTWRITEBYTECODE"}
    dice = subprocess.run(
        [sys.executable, "-v", "-c", "import suma"], capture_output=True, text=True, env=sin_tope
    ).stderr
    # `-v` avisa de si el `.pyc` vale («matches») y de si lo ha escrito («created»).
    suyas = [linea for linea in dice.splitlines() if "suma.cpython" in linea]
    vale = any("matches" in linea for linea in suyas)
    escribe = any("created" in linea or "wrote" in linea for linea in suyas)
    print(f"{cuando:28}{'usa el guardado' if vale and not escribe else 'lo traduce y lo guarda'}")


modulo.write_text("def suma(a, b):\n    return a + b\n")
pide("la primera vez")
pide("la segunda")
modulo.write_text("def suma(a, b):\n    return b + a  # otra cosa\n")
pide("con el texto cambiado")
pide("y otra vez")
