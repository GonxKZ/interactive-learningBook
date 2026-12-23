from itertools import permutations
from actores import Sistema

def banco(saldo):
    while True:
        match (yield):
            case ("mete", n):
                saldo += n
            case ("saca", n) if n <= saldo:
                saldo -= n
            case ("saca", n):
                print(f"  no hay {n}, hay {saldo}")
            case ("saldo",):
                print("  saldo", saldo)

for orden in permutations([("mete", 50), ("saca", 120)]):
    print(orden)
    sistema = Sistema()
    sistema.crea("banco", banco(100))
    for mensaje in (*orden, ("saldo",)):
        sistema.envia("banco", mensaje)
    sistema.marcha()
