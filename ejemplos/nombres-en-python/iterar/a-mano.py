caja = [0, 3]

for x in caja:
    print(x)

it = iter(caja)
while True:
    try:
        x = next(it)
    except StopIteration:
        break
    print(x)
