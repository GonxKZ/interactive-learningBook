from contesta import a_mano, contesta

casos, esperados = zip(*a_mano())
salidas = contesta(casos)
bien = sum(sale == esperado for sale, esperado in zip(salidas, esperados))
print(f"{bien} de {len(casos)} salen bien")
