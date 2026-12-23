import sys

cosas = [object(), 1.5, 5, 2**30, 2**60, "", "hola",
         (), (5, 5), [], [5, 5], {}, {"x": 5}]
for x in cosas:
    texto = "object()" if type(x) is object else repr(x)
    print(f"{sys.getsizeof(x):3}  {texto}")
