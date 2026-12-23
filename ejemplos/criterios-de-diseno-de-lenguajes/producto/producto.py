from operator import mul

a, b = [1, 2, 3], [6, 5, 4]

# region: palabra-a-palabra
c = 0
for i in range(len(a)):
    c = c + a[i] * b[i]
# endregion
print(c)

# region: de-una-vez
print(sum(map(mul, a, b)))
# endregion
