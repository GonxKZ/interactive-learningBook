import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cache-inclusiva',
  nombre: 'caché inclusiva',
  ingles: 'inclusive cache',
  variantes: ['inclusive cache', 'inclusiva', 'cachés inclusivas', 'caché exclusiva', 'exclusive cache'],
  necesidad:
    'Con dos cachés en fila hay que decidir si lo que está en la pequeña se guarda también en la grande. Repetirlo gasta sitio. No repetirlo obliga a preguntar en las dos.',
  definicion:
    '[[cache|Caché]] que guarda siempre una copia de todas las líneas que hay en las cachés más pequeñas que tiene delante. Si una línea sale de ella, tiene que salir también de las de delante.',
  frontera:
    'La inclusión es entre dos niveles concretos. En el Zen 4, la L2 es inclusiva respecto a las L1 de su núcleo y la L3 no lo es respecto a las L2. Si dos niveles no comparten ninguna línea, el de detrás se llama exclusivo, y entre los dos extremos caben casos intermedios.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'jerarquia-de-memoria',
      vinculo: 'presupone',
      explicacion: 'Solo tiene sentido si hay otra caché delante.',
    },
    {
      termino: 'cache-de-victimas',
      vinculo: 'se-distingue-de',
      explicacion:
        'La de víctimas recibe lo que la otra echa, así que tiende a guardar justo lo que la otra no tiene.',
    },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.6.3, p. 19' },
    { recurso: 'drepper-2007-memory', lugar: '§3.2, p. 16' },
  ],
});
