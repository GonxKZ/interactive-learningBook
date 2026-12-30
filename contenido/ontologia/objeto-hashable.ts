import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-hashable',
  nombre: 'objeto hashable',
  ingles: 'hashable',
  variantes: ['hashable', 'hashables'],
  necesidad:
    'Un diccionario busca cada clave donde dice un número calculado a partir de ella. Si ese número cambia, o si dos claves iguales dan números distintos, lo guardado deja de encontrarse. Hay que saber de antemano qué objetos valen.',
  definicion:
    'Objeto con un hash que no cambia mientras existe, que se puede comparar con otros y que da el mismo hash que cualquier objeto igual a él. Sirve de clave de un diccionario y de elemento de un conjunto.',
  frontera:
    'No es lo mismo que inmutable. Una tupla con una lista dentro es inmutable y no es hashable. Un objeto de una clase tuya se puede cambiar y es hashable, porque su hash sale de su identidad mientras la clase no defina `__eq__`.',
  falsosAmigos: [
    {
      palabra: 'hash',
      idioma: 'en',
      aclaracion:
        'El de un diccionario solo reparte claves, y dos claves distintas pueden tener el mismo. Los hash criptográficos, como SHA-256, están hechos para que nadie encuentre dos entradas que coincidan.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'La biblioteca estándar no trae diccionarios. Quien escribe uno elige la función y cuida de que las claves no cambien.',
    },
    cpp: {
      como: 'Una clave de `std::unordered_map` necesita una especialización de `std::hash` y una igualdad que encajen. Dentro del mapa la clave es `const`, y así no se puede cambiar.',
    },
    java: {
      como: 'Todos los objetos tienen `hashCode`. Quien redefine `equals` tiene que redefinirlo también, y nada impide usar de clave un objeto que luego cambia.',
      codigo: 'record Punto(int x, int v) {}   // equals y hashCode, hechos con los campos',
    },
    python: {
      como: 'Lo son los números, los textos y las tuplas cuyos elementos lo son. Las listas, los diccionarios y los conjuntos no, y al usarlos de clave se lanza `TypeError`.',
      codigo: '{(0, 3): "vale"}\n{[0, 3]: "no vale"}   # TypeError',
    },
    rust: {
      como: 'Una clave de `HashMap` tiene que cumplir los rasgos `Eq` y `Hash`. El mapa se queda con ella, y desde fuera no se puede cambiar, salvo que lleve dentro un `Cell` o algo parecido.',
    },
    cuda: {
      noExiste: 'No forma parte del lenguaje. Las tablas hash para la GPU vienen en bibliotecas aparte.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'es-un',
      explicacion: 'Es un objeto que además cumple esas dos condiciones.',
    },
  ],
  citas: [
    { recurso: '09-2026-python-glossary', lugar: '«hashable»' },
    { recurso: '08-guide-2026-python-datamodel', lugar: '§3.3.1, `__hash__`' },
  ],
});
