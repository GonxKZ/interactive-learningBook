def pulsa(funcion):
    return funcion("clic")

con_parametro = [lambda i=i: i for i in range(3)]
print([boton() for boton in con_parametro], [pulsa(boton) for boton in con_parametro])

con_evento = [lambda evento, i=i: i for i in range(3)]
print([pulsa(boton) for boton in con_evento])
