import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ocultacion-de-informacion',
  nombre: 'ocultación de información',
  ingles: 'information hiding',
  variantes: ['information hiding', 'esconder decisiones'],
  necesidad:
    'Si todos los archivos de un programa saben cómo se guardan los datos, cambiar la manera de guardarlos obliga a tocarlos todos.',
  definicion:
    'Manera de dividir un programa en la que cada módulo guarda una decisión que puede cambiar y no se la cuenta a los demás. Lo que se ve desde fuera está elegido para que no se note cuál fue la decisión.',
  frontera:
    'No consiste en poner `private` delante de los datos. Una clase con todos los campos privados y una función que devuelve cada uno tal como está guardado no esconde nada, porque quien la usa ya depende de cómo se guardan. Y al revés, dos funciones de C con un comentario pueden esconder una decisión sin ninguna ayuda del lenguaje.',
  falsosAmigos: [
    {
      palabra: 'seguridad por ocultación',
      idioma: 'es',
      aclaracion:
        'Es confiar en que un atacante no sepa cómo está hecho un sistema. Aquí el código puede estar a la vista de todos. Lo que se esconde es de qué puede fiarse el resto del programa.',
    },
    {
      palabra: 'hiding',
      idioma: 'en',
      aclaracion:
        'En las normas de C y de C++, un nombre *hidden* es el que queda tapado por otro igual declarado más adentro.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tipo-opaco',
      vinculo: 'se-implementa-con',
      explicacion:
        'En C, un tipo que se declara y no se define en la cabecera esconde la forma del `struct` a quien la incluye.',
    },
    {
      termino: 'ocultacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La otra ocultación les pasa a dos variables que se llaman igual, y no tiene que ver con cómo se divide un programa.',
    },
    {
      termino: 'acoplamiento',
      vinculo: 'se-distingue-de',
      explicacion:
        'El acoplamiento es lo que hay que cambiar a la vez en dos módulos. Esconder una decisión es una manera de reducirlo.',
    },
  ],
  citas: [{ recurso: '05-1972-parnas-criteria-decomposing-systems-into-modules', lugar: 'p. 4' }],
});
