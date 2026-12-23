t = ([1, 2, 3], 5)
try:
    t[0] += [4]
except TypeError as error:
    print("TypeError:", error)
print(t)
