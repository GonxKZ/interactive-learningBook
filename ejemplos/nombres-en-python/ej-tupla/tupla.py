t = ([0, 3],)
try:
    t[0] += [8]
except TypeError as error:
    print("TypeError:", error)
print(t)
