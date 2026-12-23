class Particula:
    def __del__(self):
        print("  se va la partícula")

p = Particula()
q = p
print("del p")
del p
print("del q")
del q
print("fin")
