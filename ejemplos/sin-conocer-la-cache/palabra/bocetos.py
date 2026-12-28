"""Los bits que hacen falta para distinguir unas claves, y nada más."""
CLAVES = [int(clave, 2) for clave in (
    "0010110010110101", "0010110011100001", "0110000000010111",
    "0110111100010000", "1010001101011100", "1010001101011111")]


# region: boceto
def bits_que_cuentan(claves):
    """El primer bit en el que cada clave se separa de la siguiente."""
    return sorted({(a ^ b).bit_length() - 1
                   for a, b in zip(claves, claves[1:])}, reverse=True)


def boceto(clave, bits):
    junto = 0
    for bit in bits:
        junto = junto << 1 | (clave >> bit & 1)
    return junto
# endregion


bits = bits_que_cuentan(CLAVES)
marcas = "".join("^" if b in bits else " " for b in reversed(range(16)))
for clave in CLAVES:
    print(f"{clave:016b}  {boceto(clave, bits):0{len(bits)}b}")
print(marcas.rstrip())
bocetos = [boceto(clave, bits) for clave in CLAVES]
print("en el mismo orden:", "sí" if bocetos == sorted(bocetos) else "no")

x = 0b0111000000000000
detras = sum(clave < x for clave in CLAVES)
con_bocetos = sum(b < boceto(x, bits) for b in bocetos)
print(f"\n{x:016b}  {boceto(x, bits):0{len(bits)}b}")
print(f"menores que ella: {detras}, y según los bocetos, {con_bocetos}")
