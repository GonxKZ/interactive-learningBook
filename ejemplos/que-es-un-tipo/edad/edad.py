import sys

edad = 25
print(type(edad).__name__, sys.getsizeof(edad), "bytes")
edad = "veinticinco"
print(type(edad).__name__, sys.getsizeof(edad), "bytes")
print(edad / 2)
