"""La CPU prepara fotogramas y la GPU los dibuja. ¿Cuántos puede haber a la vez?"""


# region: simular
def simular(cpu, gpu, en_vuelo, cuantos=600):
    """Cuándo empieza cada uno, cuándo pasa a la GPU y cuándo acaba."""
    fotogramas = []
    cpu_libre = gpu_libre = 0.0
    for n in range(cuantos):
        empieza = cpu_libre
        if n >= en_vuelo:  # la valla del que usa los mismos recursos
            empieza = max(empieza, fotogramas[n - en_vuelo][2])
        cpu_libre = empieza + cpu(n)
        dibuja = max(cpu_libre, gpu_libre)
        gpu_libre = dibuja + gpu
        fotogramas.append((empieza, dibuja, gpu_libre))
    return fotogramas
# endregion


def con_coma(x):
    return f"{x:.1f}".replace(".", ",")


def fila(en_vuelo, cpu, gpu):
    f = simular(cpu, gpu, en_vuelo)[100:]
    cada = (f[-1][2] - f[0][2]) / (len(f) - 1)
    espera = sum(fin - ini for ini, _, fin in f) / len(f)
    parada = 1 - gpu / cada
    print(f"{en_vuelo:4}{con_coma(cada):>16} ms{con_coma(espera):>16} ms{parada:>14.0%}")


CASOS = [
    ("CPU 6 ms, GPU 10 ms", lambda n: 6, 10),
    ("CPU 10 ms, GPU 6 ms", lambda n: 10, 6),
    ("CPU 6 ms y uno de cada diez 24, GPU 10 ms", lambda n: 24 if n % 10 == 0 else 6, 10),
]
for titulo, cpu, gpu in CASOS:
    print(titulo)
    print("  en vuelo   cada cuánto   de punta a punta   GPU parada")
    for en_vuelo in (1, 2, 3, 4):
        fila(en_vuelo, cpu, gpu)
