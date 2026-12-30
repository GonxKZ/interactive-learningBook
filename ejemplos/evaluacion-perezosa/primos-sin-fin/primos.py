def desde(n):
    while True:
        yield n
        n = n + 1

def es_primo(n):
    return n > 1 and all(n % d for d in range(2, int(n**0.5) + 1))

primos = (n for n in desde(1_000_000) if es_primo(n))
print(next(primos))
print(next(primos))
print(next(primos))
