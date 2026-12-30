from functools import reduce

energias = [4.5, 8.0, 12.5]
print(reduce(max, energias, 0.0), reduce(max, [], 0.0))
print(reduce(max, energias))
print(reduce(max, []))
