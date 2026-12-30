import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'atomicidad-multicopia',
  nombre: 'atomicidad multicopia',
  ingles: 'multicopy atomicity',
  variantes: ['multicopia atómico', 'multicopia atómica', 'multicopy atomic', 'other-multicopy atomicity'],
  necesidad:
    'De una variable puede haber una copia en cada núcleo. Quien programa quiere saber si al ver un valor nuevo puede dar por hecho que ya lo ven los demás.',
  definicion:
    'Propiedad de un modelo de memoria en el que, si una escritura la ve algún hilo distinto del que la hizo, la ven ya todos.',
  frontera:
    'El que escribe puede ver lo suyo antes, así que no llega a ser consistencia secuencial. Tampoco dice en qué orden hace cada hilo sus accesos. Un procesador puede tenerla y cruzar las cuatro parejas.',
  falsosAmigos: [
    {
      palabra: 'atomicidad',
      idioma: 'es',
      aclaracion:
        'Aquí no habla de leer y escribir de una vez. Quiere decir que todas las copias cambian como si fueran una.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coherencia-de-cache',
      vinculo: 'se-distingue-de',
      explicacion:
        'La coherencia ordena las escrituras de una misma variable. Esto habla de lo que se ve de variables distintas.',
    },
    {
      termino: 'x86-tso',
      vinculo: 'parte-de',
      explicacion: 'Sale de que la memoria de la máquina sea una sola.',
    },
  ],
  citas: [
    { recurso: 'pulte-sewell-2018-armv8', lugar: 'p. 2' },
    { recurso: '12-linux-2026-memory-barriers', lugar: '«MULTICOPY ATOMICITY»' },
  ],
});
