import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'programacion-estructurada',
  nombre: 'programación estructurada',
  ingles: 'structured programming',
  variantes: ['structured programming', 'programas estructurados', 'programa estructurado'],
  necesidad:
    'Un programa largo no cabe en la cabeza. Para fiarse de él hay que poder entender cada trozo por separado, sabiendo solo qué se cumple al entrar y qué se cumple al salir.',
  definicion:
    'Manera de escribir programas componiendo trozos que se entienden por separado. Cada uno es una secuencia, una elección o una repetición de otros más pequeños, y tiene una entrada y una salida.',
  frontera:
    'No consiste en quitarle los `go to` a un programa ya escrito. Uno sin saltos puede no entenderse, y uno con algún salto puede estar bien hecho si cada sitio al que se salta tiene un significado claro.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'invariante',
      vinculo: 'presupone',
      explicacion: 'Es lo que se puede decir de un trozo sin mirar el resto.',
    },
    {
      termino: 'salto',
      vinculo: 'alternativa-a',
      explicacion: 'Con saltos sueltos, a un sitio se puede llegar desde cualquiera.',
    },
  ],
  citas: [
    { recurso: '05-1974-knuth-structured-programming-with-goto', lugar: 'pp. 291 y 292' },
    { recurso: '05-1968-dijkstra-ewd215-go-to-considered-harmful-transcription', lugar: 'EWD215' },
  ],
});
