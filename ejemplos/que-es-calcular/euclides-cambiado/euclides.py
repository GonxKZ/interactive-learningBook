def mcd(a, b):
    while b != 0:
        a, b = b, a % b
    return a


print(mcd(1071, 462), mcd(4294967301, 3))
