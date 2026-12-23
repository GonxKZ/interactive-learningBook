"""Los kernels que ha lanzado el programa, en orden, según Nsight Systems."""
import sqlite3

consulta = """SELECT nombre.value, (kernel.end - kernel.start) / 1e6
  FROM CUPTI_ACTIVITY_KIND_KERNEL AS kernel
  JOIN StringIds AS nombre ON nombre.id = kernel.shortName
  ORDER BY kernel.start"""
print(f"{'kernel':<26}{'ms':>6}")
for nombre, ms in sqlite3.connect("registro.sqlite").execute(consulta):
    if nombre == "asum_kernel":
        break  # lo que viene después ya no busca nada
    print(f"{nombre:<26}{ms:>6.2f}")
