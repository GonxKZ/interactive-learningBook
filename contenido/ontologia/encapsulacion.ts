import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'encapsulacion',
  nombre: 'encapsulación',
  ingles: 'encapsulation',
  variantes: ['encapsulado', 'encapsulada', 'encapsular', 'encapsulation', 'implementation hiding'],
  necesidad:
    'Cuando un dato está mal, hay que mirar todas las líneas que han podido escribirlo. Si puede hacerlo el programa entero, la búsqueda no acaba y cada archivo nuevo la alarga.',
  definicion:
    'Juntar unos datos con las funciones que los tocan en un [[tipo]] que no deja nombrar los datos desde fuera. El resto del programa solo puede usarlos a través de esas funciones.',
  frontera:
    'En C++ la vigila el compilador, y solo él. Los miembros privados están escritos en la cabecera y sus bytes se pueden leer y cambiar con un puntero o con `memcpy`. Protege de los descuidos y no de quien quiera saltársela.',
  falsosAmigos: [
    {
      palabra: 'abstracción',
      idioma: 'es',
      aclaracion:
        'Abstraer es decidir qué se cuenta de una cosa y qué se calla. Encapsular es hacer que lo callado no se pueda tocar.',
    },
    {
      palabra: 'encapsulation',
      idioma: 'en',
      aclaracion: 'En redes es otra cosa, meter un paquete dentro de otro con una cabecera más.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con un tipo opaco. La cabecera declara `struct archivo;` sin decir qué lleva, y solo un archivo `.c` sabe cómo es por dentro.',
    },
    cpp: {
      como: 'Los datos detrás de `private:` y las funciones que los usan, delante.',
      codigo:
        'class Fraccion {\npublic:\n    int denominador() const { return den_; }\n\nprivate:\n    int den_;\n};',
    },
    java: {
      como: 'Con campos `private`. Además del compilador lo comprueba la máquina virtual, cuando el código usa ese nombre por primera vez.',
    },
    python: {
      como: 'Es un acuerdo. Un nombre que empieza por `_` pide que no lo toquen, y el lenguaje no lo impide.',
    },
    rust: {
      como: 'Los campos son privados mientras no se diga `pub`, y quien pone la frontera es el módulo. Dos tipos del mismo módulo se ven los campos.',
    },
    cuda: { como: 'Vale lo de C++. El compilador la comprueba también en el código de la GPU.' },
  },
  vecinos: [
    {
      termino: 'control-de-acceso',
      vinculo: 'se-implementa-con',
      explicacion: 'En C++, las palabras `public` y `private` son las que cierran el paso.',
    },
    {
      termino: 'invariante-de-clase',
      vinculo: 'se-distingue-de',
      explicacion:
        'La invariante es lo que hay que cuidar, y encapsular es la manera de que pocos puedan romperla.',
    },
    {
      termino: 'tipo-opaco',
      vinculo: 'alternativa-a',
      explicacion:
        'Un tipo opaco esconde también cuánto mide el objeto. A cambio solo se puede manejar con punteros.',
    },
  ],
  citas: [
    { recurso: '07-book-2000-eckel-thinking-in-cpp-vol1', lugar: 'cap. 5, «The class»' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.8.1, párr. 1' },
  ],
});
