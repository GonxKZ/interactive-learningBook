import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cache-de-victimas',
  nombre: 'caché de víctimas',
  ingles: 'victim cache',
  variantes: ['victim cache', 'cachés de víctimas'],
  necesidad:
    'En una caché de correspondencia directa, dos líneas que chocan se echan una a otra sin parar. Añadir vías a toda la caché para arreglar unos pocos choques sale caro.',
  definicion:
    '[[cache|Caché]] que se llena con las líneas que otra acaba de echar, y no con las que se piden a la memoria.',
  frontera:
    'La de Jouppi, en 1990, era un rincón de unas pocas líneas al lado de una caché de correspondencia directa. En los procesadores de AMD, la L3 es de víctimas y mide megabytes. La idea es la misma, y a esa escala tiene otra ventaja, que se guardan menos líneas repetidas.',
  falsosAmigos: [
    {
      palabra: 'víctima',
      idioma: 'es',
      aclaracion: 'Es la línea que la regla de reemplazo ha elegido para salir. No ha pasado nada malo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache',
      vinculo: 'es-un',
      explicacion: 'Guarda copias como cualquier otra. Lo que cambia es de dónde le llegan.',
    },
    {
      termino: 'fallo-de-conflicto',
      vinculo: 'presupone',
      explicacion: 'Se inventó para quitar conflictos sin pagar más vías.',
    },
  ],
  citas: [
    {
      recurso: 'ref-jouppi-1990-victim-cache',
      lugar: 'título',
    },
    {
      recurso: 'amd-2023-sog-zen4-57647',
      lugar: '§2.6.4, p. 19',
    },
    {
      recurso: 'mutlu-eth-2022-lec23-caches',
      lugar: 'p. 136',
    },
  ],
});
