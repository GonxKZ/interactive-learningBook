from ctypes import CDLL, byref, c_float, sizeof
from particula import Particula

# region: usa
fisica = CDLL('./libfisica.so')
fisica.rapidez.restype = c_float

p = Particula(y=10, vx=3, vy=4, viva=True)
print('rapidez', fisica.rapidez(byref(p)))
fisica.avanza(byref(p), c_float(0.25))
# endregion
print(f'x={p.x} y={p.y:.4f} edad={p.edad}, {sizeof(p)} bytes')
