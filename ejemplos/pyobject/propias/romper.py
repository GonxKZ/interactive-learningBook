import os, prestar

class Particula:
    def __del__(self):
        print("se va la partícula", flush=True)

caja = [Particula()]
prestar.mal(caja)
print("la caja sigue teniendo", len(caja), flush=True)
os._exit(0)     # antes de que alguien toque lo que queda
