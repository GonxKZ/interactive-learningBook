import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'futex',
  nombre: 'futex',
  ingles: 'futex',
  variantes: ['futexes', 'fast user-space locking'],
  necesidad:
    'Si cada vez que se coge un cerrojo hay que entrar en el núcleo, se paga una llamada al sistema aunque no espere nadie. Y sin entrar en el núcleo no hay manera de dormir a un hilo.',
  definicion:
    '[[llamada-al-sistema|Llamada al sistema]] de Linux que duerme a un [[hilo|hilo]] solo si un entero de la memoria del programa sigue valiendo lo que se le dice, o que despierta a los que duermen por ese entero.',
  frontera:
    'No es un cerrojo. El núcleo no sabe qué quiere decir el entero, y quien lo cambia es el programa. Con futex se hacen mutex, variables de condición y semáforos.',
  falsosAmigos: [
    {
      palabra: 'fast',
      idioma: 'en',
      aclaracion: 'La *f* viene de *fast*. Lo rápido es el camino en el que no hace falta llamar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'llamada-al-sistema',
      vinculo: 'es-un',
      explicacion: 'Se entra en el núcleo, y por eso se evita mientras se puede.',
    },
    {
      termino: 'cerrojo',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la pieza con la que se construye uno que duerme.',
    },
  ],
  citas: [
    { recurso: 'linux-2026-man7-futex', lugar: 'DESCRIPTION' },
    { recurso: '03-paper-2011-drepper-futex-2011', lugar: '§2, p. 1 y 2' },
  ],
});
