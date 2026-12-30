notas = [7, 4, 9, 5, 8]
clase = ("3B", notas)
antes = clase

clase += (22,)
print("antes:", antes)
print("clase:", clase)
print("llevan la misma lista:", clase[1] is antes[1])
