import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comprobacion-de-drop',
  nombre: 'comprobación de drop',
  ingles: 'drop check',
  variantes: ['dropck', 'drop check', 'drop checker'],
  necesidad:
    'Dos variables del mismo bloque no se destruyen a la vez. Si la que cae después tiene una referencia a la que cae antes, y su destructor la mira, lee algo que ya no existe.',
  definicion:
    'Regla del compilador que cuenta el [[destructor]] de un valor como un uso de todas las referencias que lleva dentro. Lo que esas referencias miran tiene que seguir vivo en ese momento.',
  frontera:
    'Solo se aplica si el tipo tiene destructor. Se fija en la firma de `Drop` y no en lo que hace, así que un destructor vacío cuenta igual.',
  falsosAmigos: [
    {
      palabra: 'drop',
      idioma: 'en',
      aclaracion:
        'Esta comprobación no destruye nada ni decide el orden. Rechaza programas en los que el orden que ya hay sería peligroso.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay destructores.' },
    cpp: {
      noExiste:
        'Los objetos de un bloque se destruyen en orden inverso, y nadie comprueba si un destructor usa algo que ya se ha destruido.',
    },
    java: { noExiste: 'No hay destructores.' },
    python: { noExiste: 'Un objeto no desaparece mientras se pueda llegar a él.' },
    rust: {
      como: 'Da un E0597 que habla de cuándo se ejecuta el destructor. La biblioteca estándar tiene un atributo para saltársela en tipos como `Vec`.',
    },
    cuda: { noExiste: 'Es C++, y nadie lo comprueba.' },
  },
  vecinos: [
    {
      termino: 'destructor',
      vinculo: 'presupone',
      explicacion: 'Solo hay algo que comprobar si se ejecuta uno.',
    },
    {
      termino: 'tiempo-de-vida',
      vinculo: 'presupone',
      explicacion: 'Alarga el de las referencias que hay dentro hasta el punto en que se destruye el valor.',
    },
  ],
  citas: [
    { recurso: '10-2013-rfc-0769-sound-generic-drop', lugar: '«Summary»' },
    { recurso: '10-2026-rustonomicon-print', lugar: '«Drop Check»' },
  ],
});
