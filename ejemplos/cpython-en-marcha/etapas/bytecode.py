import dis
from mitad import mitad

dis.dis(mitad)
print("constantes:", mitad.__code__.co_consts)
