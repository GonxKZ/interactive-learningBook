from ctypes import CDLL, byref, c_float
from particula import Cambiada

fisica = CDLL('./libfisica.so')
fisica.rapidez.restype = c_float
p = Cambiada(y=10, vx=3, vy=4, viva=True)
print('rapidez', fisica.rapidez(byref(p)))
