import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paralelismo-de-memoria',
  nombre: 'paralelismo de memoria',
  ingles: 'memory-level parallelism',
  variantes: ['memory-level parallelism', 'MLP'],
  necesidad:
    'Con un fallo cada vez, traer cien líneas cuesta cien viajes. La memoria puede atender muchos encargos a la vez, y si se le hacen de uno en uno está casi siempre parada.',
  definicion:
    'Tener varios [[fallo-de-cache|fallos de caché]] en camino a la vez, de modo que sus esperas se solapan.',
  frontera:
    'Solo es posible si las direcciones se saben de antemano. El tope lo pone el núcleo, con las entradas de la tabla en la que apunta los fallos pendientes. No hace que ninguna línea llegue antes.',
  falsosAmigos: [
    {
      palabra: 'paralelismo',
      idioma: 'es',
      aclaracion:
        'No hacen falta varios hilos ni varios núcleos. Lo consigue un núcleo solo, con un programa corriente.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'fallo-de-cache', vinculo: 'presupone', explicacion: 'Lo que va en paralelo son los fallos.' },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.12, p. 40' },
    { recurso: 'slotin-2022-alg-08_external_memory_model', lugar: 'Cache-Aware Model' },
  ],
});
