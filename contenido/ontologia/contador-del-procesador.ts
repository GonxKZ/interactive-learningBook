import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contador-del-procesador',
  nombre: 'contador del procesador',
  ingles: 'performance monitoring counter',
  variantes: ['contadores del procesador', 'contador de rendimiento', 'contadores de rendimiento'],
  necesidad:
    'Dos bucles con las mismas instrucciones pueden tardar cuarenta veces distinto. El motivo está dentro del núcleo, en los fallos de caché o en los saltos mal predichos, y desde el programa no se ve.',
  definicion:
    'Un registro de cada núcleo que suma uno cada vez que ocurre lo que se le ha pedido vigilar, como un ciclo, una instrucción retirada, un fallo de caché o un salto mal predicho.',
  frontera:
    'Hay pocos. Si se piden más sucesos que contadores, el núcleo del sistema los va turnando y el total de cada uno es una estimación. Para usarlos hace falta permiso.',
  falsosAmigos: [
    {
      palabra: 'contador de programa',
      idioma: 'es',
      aclaracion: 'Ese es el registro que guarda la dirección de la instrucción que toca, y no cuenta nada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'perfil-por-muestreo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con un contador se puede hacer un perfil si interrumpe al programa cada cierto número de sucesos.',
    },
  ],
  citas: [
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.9.1, p. 73' },
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§5.3, p. 106' },
  ],
});
