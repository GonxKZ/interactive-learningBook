from ctypes import CDLL, byref
from particula import Particula

fisica = CDLL('./libfisica.so')
p = Particula(y=10, vx=3, vy=4, viva=True)
print('rapidez', fisica.rapidez(byref(p)))
