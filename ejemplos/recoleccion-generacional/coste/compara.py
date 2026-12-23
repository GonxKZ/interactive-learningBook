# Ejecuta Escribe con cada recolector y compara lo que tarda cada escritura con lo que tarda en Epsilon.
import subprocess
import sys

ORDENES = {
    "Epsilon": ["-XX:+UnlockExperimentalVMOptions", "-XX:+UseEpsilonGC"],
    "Serial": ["-XX:+UseSerialGC"],
    "Parallel": ["-XX:+UseParallelGC"],
    "Shenandoah": ["-XX:+UseShenandoahGC"],
    "ZGC": ["-XX:+UseZGC", "-XX:+ZGenerational"],
    "G1": ["-XX:+UseG1GC"],
}
mejor = dict.fromkeys(ORDENES, float("inf"))
for vez in range(5):
    for cual, opciones in ORDENES.items():
        hecho = subprocess.run(["java", *opciones, "-Xms256m", "-Xmx256m", "Escribe"], capture_output=True, text=True)
        if hecho.returncode != 0:
            sys.exit(hecho.stdout + hecho.stderr)
        mejor[cual] = min(mejor[cual], float(hecho.stdout.replace(",", ".")))
for cual, tarda in mejor.items():
    print(f"{cual:<11}{tarda / mejor['Epsilon']:.1f}")
