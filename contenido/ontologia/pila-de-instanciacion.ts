import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pila-de-instanciacion',
  nombre: 'pila de instanciación',
  ingles: 'instantiation stack',
  variantes: ['pila de instanciaciones', 'instantiation backtrace'],
  necesidad:
    'El error está dentro de una biblioteca, en una función que no has llamado tú, y hay que saber cómo se ha llegado allí.',
  definicion:
    'La lista de instancias que se estaban escribiendo cuando apareció el error, desde la línea del programa que pidió la primera hasta la que ha fallado.',
  frontera:
    'Se parece a la pila de llamadas y es otra cosa. Nadie ha llamado a nadie, porque el programa todavía no existe.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: { como: 'Las líneas «required from» de GCC y las notas «in instantiation of» de Clang.' },
    java: { noExiste: 'El error sale en la llamada o en el propio genérico.' },
    python: { noExiste: 'Los errores de tipos salen al ejecutar.' },
    rust: { noExiste: 'El cuerpo se ha comprobado antes, y el error sale en la llamada.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'instanciacion', vinculo: 'presupone', explicacion: 'Está hecha de instancias pendientes.' },
  ],
  citas: [
    { recurso: '08-paper-1988-stroustrup-parameterized-types', lugar: '§7.1, pág. 9' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.9.2, párr. 16' },
  ],
});
