from ctypes import Structure, c_bool, c_float, c_int

# region: struct
class Particula(Structure):
    _fields_ = [
        ('id', c_int),
        ('x', c_float),
        ('y', c_float),
        ('vx', c_float),
        ('vy', c_float),
        ('viva', c_bool),
        ('edad', c_int),
    ]
# endregion

class Cambiada(Structure):
    _fields_ = [
        ('id', c_int),
        ('vx', c_float),
        ('vy', c_float),
        ('x', c_float),
        ('y', c_float),
        ('viva', c_bool),
        ('edad', c_int),
    ]
