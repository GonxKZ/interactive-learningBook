import gc
import weakref

def crea():
    def baja(k):
        return 0 if k == 0 else baja(k - 1)
    return baja

gc.disable()
baja = crea()
print("en su celda está ella misma:", baja.__closure__[0].cell_contents is baja)

aviso = weakref.ref(baja)
del baja
print("sin nadie que la guarde, sigue en memoria:", aviso() is not None)
gc.collect()
print("después del recolector:", aviso() is not None)
