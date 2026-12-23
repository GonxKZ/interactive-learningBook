"""Cuánta CPU gasta el mismo programa solo y dentro de Callgrind."""
import resource
import subprocess

CALLGRIND = ["valgrind", "-q", "--tool=callgrind",
             "--callgrind-out-file=cuenta"]


def segundos(orden):
    antes = resource.getrusage(resource.RUSAGE_CHILDREN).ru_utime
    subprocess.run(orden, check=True)
    return resource.getrusage(resource.RUSAGE_CHILDREN).ru_utime - antes


solo = segundos(["./llano", "200"])
dentro = segundos([*CALLGRIND, "./llano", "200"])
print(f"dentro de Callgrind gasta {dentro / solo:.0f} veces más CPU")
