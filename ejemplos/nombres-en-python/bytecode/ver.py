import dis

for linea in "b = a", "b += 1", "b.append(1)", "b[0] = 1":
    print(linea)
    codigo = compile(linea, "ejemplo", "exec")
    for paso in list(dis.get_instructions(codigo))[1:-2]:
        dato = paso.argrepr or paso.arg
        print("   ", paso.opname, "" if dato is None else dato)
