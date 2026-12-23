def por(factor):
    def multiplica(x):
        return factor * x
    return multiplica

doble, triple = por(2), por(3)
print(doble(5), triple(5))
