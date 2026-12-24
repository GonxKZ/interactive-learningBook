import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'jit-de-trazas',
  nombre: 'JIT de trazas',
  ingles: 'tracing JIT',
  variantes: ['compilador de trazas', 'compilación por trazas', 'tracing JIT', 'tracing JIT compiler'],
  necesidad:
    'Un método tiene muchos caminos y un bucle suele ir siempre por el mismo. Compilar los demás es trabajo que casi nunca se aprovecha.',
  definicion:
    'Un compilador que apunta las operaciones de una vuelta de un bucle según se ejecutan, sin parar en las llamadas, y compila esa lista. Donde el programa podía haber ido por otro lado pone una guarda, que es una comprobación con salida al intérprete.',
  frontera:
    'La unidad es el camino recorrido y no el método. En una traza no hay ningún sitio en el que se junten dos caminos. Para cada camino que resulte importante hace falta otra.',
  falsosAmigos: [
    {
      palabra: 'traza de la pila',
      idioma: 'es',
      aclaracion: 'La lista de llamadas en marcha que se imprime con un error. No se compila nada con ella.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'compilacion-escalonada',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los escalones de HotSpot compilan métodos enteros. Los dos cuentan vueltas para elegir por dónde empezar.',
    },
    {
      termino: 'despacho-de-bytecode',
      vinculo: 'presupone',
      explicacion:
        'Si el programa que se apunta es un intérprete, una vuelta de su bucle es un solo bytecode.',
    },
  ],
  citas: [{ recurso: '09-2009-bolz-et-al-tracing-meta-level-pypy-jit', lugar: '§3, pp. 2 y 3' }],
});
