import gc
import weakref

def crea():
    def par(k):
        return k == 0 or impar(k - 1)
    def impar(k):
        return k != 0 and par(k - 1)
    return par

gc.disable()
par = crea()
impar = par.__closure__[0].cell_contents
print(par(7), par.__code__.co_freevars, impar.__code__.co_freevars)
avisos = [weakref.ref(par), weakref.ref(impar)]
del par, impar
print([aviso() is not None for aviso in avisos])
gc.collect()
print([aviso() is not None for aviso in avisos])
