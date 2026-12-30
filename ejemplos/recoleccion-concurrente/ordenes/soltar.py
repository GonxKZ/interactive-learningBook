from ordenes import de_borrado, de_insercion, prueba

SOLTAR = (("a", None),)  # nadie más tiene a c: pasa a ser basura

for barrera in (de_insercion, de_borrado):
    prueba(barrera.__name__, SOLTAR, barrera)
