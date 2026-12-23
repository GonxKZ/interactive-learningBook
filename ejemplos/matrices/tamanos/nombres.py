"""Saca del registro de Nsight Systems los kernels que lanzó cuBLAS y con cuántos bloques."""
import re
import sqlite3

FORMAS = ["64 x 64 x 64", "128 x 128 x 128", "512 x 512 x 512", "4096 x 4096 x 4096", "4096 x 4096 x 64",
          "128 x 128 x 262144", "4096^3 con TF32"]
filas = sqlite3.connect("registro.sqlite").execute(
    "select s.value, gridX, gridY, gridZ, blockX * blockY * blockZ, staticSharedMemory + dynamicSharedMemory "
    "from CUPTI_ACTIVITY_KIND_KERNEL k join StringIds s on s.id = k.demangledName order by start")
print(f"{'filas x columnas x K':<21}{'kernel':<55}{'bloques':>12}{'hilos':>7}{'KiB':>6}")
formas = iter(FORMAS)
for nombre, x, y, z, hilos, compartida in filas:
    corto = re.search(r"ampere_sgemm\w+|splitKreduce_kernel|cutlass_80\w+", nombre)[0]
    forma = "" if corto == "splitKreduce_kernel" else next(formas)
    print(f"{forma:<21}{corto:<55}{f'{x} x {y} x {z}':>12}{hilos:>7}{compartida / 1024:>6.1f}")
