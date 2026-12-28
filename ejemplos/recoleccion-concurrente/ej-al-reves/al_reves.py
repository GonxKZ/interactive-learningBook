from ordenes import de_borrado, de_insercion, ninguna, prueba

AL_REVES = (("a", None), ("b", "c"))

for barrera in (ninguna, de_insercion, de_borrado):
    for pasos in prueba(barrera.__name__, AL_REVES, barrera):
        print("   ", ", ".join(pasos))
