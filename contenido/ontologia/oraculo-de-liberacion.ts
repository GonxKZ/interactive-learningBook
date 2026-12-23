import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'oraculo-de-liberacion',
  nombre: 'oráculo de liberación',
  ingles: 'oracular memory management',
  variantes: [
    'oracular memory management',
    'oracular memory manager',
    'reachability oracle',
    'liveness oracle',
  ],
  necesidad:
    'Para saber cuánto cuesta el recolector de Java habría que medir el mismo programa liberando a mano, y en Java no hay ningún `free` que escribir.',
  definicion:
    'Una lista, sacada de una ejecución anterior, que dice en qué momento se puede liberar cada objeto. Al repetir el programa sin recolector, se consulta la lista y se llama a `free` justo ahí.',
  frontera:
    'Solo existe para medir. Nadie puede saber de antemano cuándo muere cada objeto de un programa que aún no se ha ejecutado.',
  falsosAmigos: [
    {
      palabra: 'oráculo',
      idioma: 'es',
      aclaracion:
        'En las pruebas de programas es quien sabe si un resultado está bien, y en la teoría de la computación, una caja que contesta sin decir cómo.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '04-paper-2005-hertz-gcvsmalloc-2005', lugar: '§1, §2 y §3.1' }],
});
