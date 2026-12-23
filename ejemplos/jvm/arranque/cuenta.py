"""Cuenta de dónde salen las clases que carga un hola mundo."""
import collections, re, subprocess, sys

salida = subprocess.run(["java", *sys.argv[1:], "-Xlog:class+load", "Hola"], capture_output=True, text=True).stdout
clases = re.findall(r"\[class,load\] (\S+) source: (\w+)", salida)
SITIOS = {"shared": "del archivo compartido", "jrt": "de los módulos del JDK", "file": "de esta carpeta"}
for sitio, cuantas in collections.Counter(SITIOS[de] for _, de in clases).items():
    print(f"{cuantas:4} {sitio}")
print(f"{len(clases):4} en total, y la primera es {clases[0][0]}")
