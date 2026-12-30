"""Lee un archivo .class: la tabla de constantes, los métodos y su código."""
import struct, sys

# region: constantes
# Número de cada clase de constante, su nombre y cómo están escritos sus datos.
CLASES = {
    1: ("Utf8", None), 3: ("Integer", ">i"), 4: ("Float", ">f"), 5: ("Long", ">q"), 6: ("Double", ">d"),
    7: ("Class", ">H"), 8: ("String", ">H"), 9: ("Fieldref", ">HH"), 10: ("Methodref", ">HH"),
    11: ("InterfaceMethodref", ">HH"), 12: ("NameAndType", ">HH"), 15: ("MethodHandle", ">BH"),
    16: ("MethodType", ">H"), 17: ("Dynamic", ">HH"), 18: ("InvokeDynamic", ">HH"),
}
# endregion

class Clase:
    # region: lee
    def __init__(self, datos):
        self.datos, self.sitio = datos, 0
        self.magico, self.menor, self.mayor, cuantas = self.toma(">IHHH")
        self.constantes = {}
        numero = 1
        while numero < cuantas:
            nombre, forma = CLASES[self.toma(">B")[0]]
            if forma is None:
                self.constantes[numero] = (nombre, self.trozo(self.toma(">H")[0]).decode())
            else:
                self.constantes[numero] = (nombre, *self.toma(forma))
            numero += 2 if nombre in ("Long", "Double") else 1
        self.permisos, self.esta, self.padre, interfaces = self.toma(">HHHH")
        self.trozo(2 * interfaces)
        self.campos = [self.miembro() for _ in range(self.toma(">H")[0])]
        self.metodos = [self.miembro() for _ in range(self.toma(">H")[0])]
        self.atributos = self.lee_atributos()
    # endregion

    def toma(self, forma):
        valores = struct.unpack_from(forma, self.datos, self.sitio)
        self.sitio += struct.calcsize(forma)
        return valores

    def trozo(self, largo):
        self.sitio += largo
        return self.datos[self.sitio - largo:self.sitio]

    # region: miembro
    def miembro(self):
        _, nombre, tipo = self.toma(">HHH")
        return self.dice(nombre), self.dice(tipo), self.lee_atributos()

    def lee_atributos(self):
        """Cada atributo lleva su nombre y su largo, así que se puede saltar uno que no se conozca."""
        hechos = {}
        for _ in range(self.toma(">H")[0]):
            nombre, largo = self.toma(">HI")
            hechos[self.dice(nombre)] = self.sitio
            self.trozo(largo)
        return hechos
    # endregion

    # region: dice
    def dice(self, numero):
        """Sigue los números hasta llegar a un texto."""
        nombre, *datos = self.constantes[numero]
        if nombre in ("Utf8", "Integer", "Float", "Long", "Double"):
            return str(datos[0])
        return {"NameAndType": ":", "Class": ""}.get(nombre, ".").join(self.dice(n) for n in datos)
    # endregion

    # region: codigo
    def codigo(self, metodo):
        """Dónde empieza el código de un método, cuánto mide, y las casillas que pide para variables y pila."""
        for nombre, tipo, atributos in self.metodos:
            if nombre == metodo:
                en = atributos["Code"]
                pila, variables, largo = struct.unpack_from(">HHI", self.datos, en)
                return en + 8, largo, variables, pila, tipo
    # endregion


if __name__ == "__main__":
    clase = Clase(open(sys.argv[1], "rb").read())
    # region: escribe
    print(f"{clase.magico:X}, versión {clase.mayor}.{clase.menor}, {len(clase.datos)} bytes")
    for numero, (nombre, *datos) in clase.constantes.items():
        print(f"{numero:4} {nombre:12} {' '.join(map(str, datos)):24} {clase.dice(numero) if nombre != 'Utf8' else ''}".rstrip())
    for nombre, tipo, _ in clase.metodos:
        print("método", nombre, tipo)
    # endregion
