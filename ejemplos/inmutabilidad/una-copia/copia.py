notas = [7, 4, 9, 5, 8]
con_la_lista = ("3B", notas)
con_una_copia = ("3B", tuple(notas))

notas.sort()
print(con_la_lista)
print(con_una_copia)

fijas = con_una_copia[1]
print("la tupla de una tupla es ella misma:", tuple(fijas) is fijas)
