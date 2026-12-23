from simbolo import caminos


# region: precio
def precio(gramos):
    total = gramos * 3
    if gramos > 20_000:
        total = total - 5000
    assert not total == 1_234_567, "total 1234567"
    return total
# endregion


if __name__ == "__main__":
    for condiciones, gramos, sale in caminos(precio):
        pasos = " y ".join(f"{por}g{mas:+} {signo} 0" for por, mas, signo in condiciones)
        falla = f"  {sale}" if isinstance(sale, str) and gramos is not None else ""
        print(f"{pasos:<34}", "nadie llega" if gramos is None else f"gramos = {gramos}{falla}")
