import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'resolucion-de-sobrecarga',
  nombre: 'resolución de sobrecarga',
  ingles: 'overload resolution',
  variantes: ['resolver la sobrecarga'],
  necesidad:
    'Con diez funciones que se llaman igual, una llamada tiene que acabar en una sola, y quien lee el programa tiene que poder saber en cuál.',
  definicion:
    'El procedimiento con el que el compilador elige a qué función va una llamada. Reúne las que se llaman así, descarta las que no pueden recibir los argumentos y se queda con la que los recibe mejor.',
  frontera:
    'Solo mira los tipos de los argumentos. Lo que devuelve cada función no cuenta, y que esté borrada o sea privada se comprueba cuando ya se ha elegido.',
  falsosAmigos: [
    {
      palabra: 'overriding',
      idioma: 'en',
      aclaracion:
        'Es otra cosa. Sobrescribir es cambiar en una derivada un método de la base, y se decide al ejecutar.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'No puede haber dos funciones con el mismo nombre. `_Generic` elige entre expresiones según un tipo.',
    },
    cpp: { como: 'En tres pasos, con las [[funcion-viable|viables]] en medio.' },
    java: {
      como: 'También al compilar, y en tres fases. Primero sin envolver números en objetos, después envolviéndolos y al final con argumentos variables.',
    },
    python: { noExiste: 'La última definición sustituye a la anterior.' },
    rust: { noExiste: 'No hay sobrecarga. Se usan nombres distintos o un rasgo.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'secuencia-de-conversion-implicita',
      vinculo: 'presupone',
      explicacion: 'Es lo que se compara.',
    },
    {
      termino: 'funcion-virtual',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella se elige al ejecutar, según el objeto.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§12.2.1' }],
});
