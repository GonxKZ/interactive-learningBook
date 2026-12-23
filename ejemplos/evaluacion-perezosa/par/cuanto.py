class Lista:
    def __init__(self, primero, resto):
        self.primero, self.resto = primero, resto

def desde(n):
    print("  se crea el nodo del", n)
    return Lista(lambda: n * n, lambda: desde(n + 1))

lista = desde(1)
print("pedir la lista da un nodo:", type(lista).__name__)
print("pedir el segundo elemento da", lista.resto().primero())
