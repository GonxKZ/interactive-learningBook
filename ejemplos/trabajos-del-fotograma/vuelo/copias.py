"""La CPU tarda 6 ms y la GPU 10. ¿Qué fotograma encuentra la GPU en la memoria?"""


# region: copias
def dibujados(copias, con_valla, cuantos=40):
    escrito = []  # cuándo, en qué copia y qué fotograma
    acaba = []  # cuándo termina la GPU con cada uno
    cpu_libre = gpu_libre = 0
    for n in range(1, cuantos + 1):
        empieza = cpu_libre
        if con_valla and n > copias:
            empieza = max(empieza, acaba[n - 1 - copias])
        escrito.append((empieza, n % copias, n))
        cpu_libre = empieza + 6
        dibuja = max(cpu_libre, gpu_libre)
        gpu_libre = dibuja + 10
        acaba.append(gpu_libre)
    # Lo último que se escribió en su copia antes de que acabara de leerla.
    return [max(f for cuando, copia, f in escrito
                if copia == n % copias and cuando < fin)
            for n, fin in enumerate(acaba[:10], 1)]
# endregion


for con_valla in (False, True):
    print("la CPU espera a la GPU" if con_valla else "la CPU no espera")
    for copias in (1, 2, 3):
        fila = " ".join(f"{f:2}" for f in dibujados(copias, con_valla))
        print(f"  {copias} {'copia ' if copias == 1 else 'copias'}  {fila}")
