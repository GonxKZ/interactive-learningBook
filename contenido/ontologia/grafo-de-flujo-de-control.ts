import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grafo-de-flujo-de-control',
  nombre: 'grafo de flujo de control',
  ingles: 'control-flow graph',
  variantes: ['grafos de flujo de control', 'control-flow graph', 'control flow graph', 'CFG'],
  necesidad:
    'Para saber qué valor tiene una variable en un punto hay que saber por dónde se ha podido llegar a él, y en el texto de un programa esos caminos no están escritos.',
  definicion:
    'Un grafo con un nodo por cada bloque básico y una flecha de un bloque a otro si después del primero se puede ejecutar el segundo. Tiene una sola entrada.',
  frontera:
    'Enseña los caminos posibles según los saltos, y no los que se recorren de verdad. Si una condición es siempre falsa, su flecha sigue en el grafo. Tampoco dice cuántas vueltas da un bucle.',
  falsosAmigos: [
    {
      palabra: 'call graph',
      idioma: 'en',
      aclaracion:
        'El grafo de llamadas tiene un nodo por función y dice cuál llama a cuál. El de flujo de control mira dentro de una sola función.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bloque-basico',
      vinculo: 'presupone',
      explicacion: 'Sus nodos son bloques básicos.',
    },
    {
      termino: 'dominancia',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una flecha del grafo dice que se puede ir de un bloque a otro. La dominancia dice que hay que pasar por uno para llegar a otro, y se calcula mirando todas las flechas.',
    },
  ],
  citas: [
    { recurso: '06-2020-cornell-cs6120-lesson-02-representing-programs-bril', lugar: '«Gist»' },
    { recurso: '06-1991-cytron-et-al-efficiently-computing-ssa', lugar: '§2, p. 456' },
  ],
});
