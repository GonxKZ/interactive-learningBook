import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'argumento-extremo-a-extremo',
  nombre: 'argumento de extremo a extremo',
  ingles: 'end-to-end argument',
  variantes: ['de extremo a extremo', 'argumentos de extremo a extremo'],
  necesidad:
    'Hay que decidir en qué capa se pone una comprobación, y ponerla en todas cuesta dinero y tiempo.',
  definicion:
    'Razonamiento que dice que algunas garantías solo pueden darlas los programas de los dos extremos, porque son los únicos que saben qué significa que algo haya salido bien. Lo que haga la red por el camino es una ayuda y no las sustituye.',
  frontera:
    'No prohíbe poner comprobaciones abajo. Pueden merecer la pena para ir más deprisa. Dice que no bastan, y que por eso no tienen que ser perfectas.',
  falsosAmigos: [
    {
      palabra: 'end-to-end',
      idioma: 'en',
      aclaracion:
        'Un cifrado de extremo a extremo es un caso particular. Una prueba *end-to-end* es la que usa el programa entero, y no tiene que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-parcial',
      vinculo: 'presupone',
      explicacion: 'Si nada pudiera fallar por el camino, daría igual dónde se comprobara.',
    },
  ],
  citas: [{ recurso: '16_pap_1984_saltzer_reed_clark_end_to_end_arguments_system_design', lugar: 'pp. 2-4' }],
});
