import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-escritura-diferida',
  titulo: 'Tres escrituras en la caché y una sola en la memoria',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'nucleo',
      nombre: 'El núcleo',
      queEs: 'Ejecuta un bucle que suma en `total` y, al acabar, sigue con otros datos.',
    },
    {
      id: 'cache',
      nombre: 'La caché',
      queEs: 'Es de escritura diferida, y al empezar no tiene la línea de `total`.',
      termino: 'escritura-diferida',
    },
    {
      id: 'memoria',
      nombre: 'La memoria de detrás',
      queEs: 'Puede ser otra caché o la memoria principal. Tiene `total = 0`.',
    },
  ],
  intercambios: [
    {
      id: 'primera',
      de: 'nucleo',
      a: 'cache',
      sale: 0,
      llega: 1,
      texto: 'total = 5',
      explicacion: 'La línea no está, así que esta escritura es un fallo.',
    },
    {
      id: 'pide-la-linea',
      de: 'cache',
      a: 'memoria',
      sale: 2,
      llega: 3,
      texto: 'dame la línea',
      explicacion:
        'Aunque solo se vayan a cambiar cuatro bytes, hacen falta los otros sesenta. Si no los trajera, no sabría qué devolver después.',
    },
    {
      id: 'llega-la-linea',
      de: 'memoria',
      a: 'cache',
      sale: 4,
      llega: 5,
      texto: '64 bytes, total = 0',
      explicacion:
        'La caché la guarda, escribe el 5 encima y enciende el bit de sucio. Desde ahora las dos copias dicen cosas distintas.',
    },
    {
      id: 'segunda',
      de: 'nucleo',
      a: 'cache',
      sale: 6,
      llega: 7,
      texto: 'total = 9',
      explicacion: 'Ya está la línea. Se escribe y no se avisa a nadie.',
    },
    {
      id: 'tercera',
      de: 'nucleo',
      a: 'cache',
      sale: 8,
      llega: 9,
      texto: 'total = 14',
      explicacion: 'El 5 y el 9 no los llegará a ver nunca la memoria.',
    },
    {
      id: 'otra-linea',
      de: 'nucleo',
      a: 'cache',
      sale: 11,
      llega: 12,
      texto: 'lee otra dirección',
      explicacion:
        'Cae en el mismo conjunto, que está lleno, y a la regla de reemplazo le toca echar la línea de `total`.',
    },
    {
      id: 'devuelve',
      de: 'cache',
      a: 'memoria',
      sale: 13,
      llega: 14,
      texto: '64 bytes, total = 14',
      explicacion:
        'Como estaba sucia, antes de tirarla hay que copiarla entera. Si hubiera estado limpia, este viaje no existiría.',
    },
  ],
  actividades: [
    {
      id: 'espera-la-linea',
      de: 'cache',
      desde: 2,
      hasta: 5,
      texto: 'Falta la línea',
      explicacion: 'El núcleo no tiene por qué parar. La escritura aguarda en una cola y él sigue adelante.',
      espera: true,
    },
    {
      id: 'sucia',
      de: 'cache',
      desde: 5,
      hasta: 14,
      texto: 'Línea sucia',
      explicacion: 'La única copia buena está aquí.',
      espera: false,
    },
    {
      id: 'atrasada',
      de: 'memoria',
      desde: 5,
      hasta: 14,
      texto: 'Dice total = 0',
      explicacion: 'Quien leyera ahora la memoria sin pasar por esta caché se llevaría un valor viejo.',
      espera: false,
    },
  ],
  citas: [
    { recurso: 'cmu-15213-2015-12-cache-memories', lugar: 'p. 16' },
    { recurso: 'mutlu-eth-2022-lec23-caches', lugar: 'pp. 114 y 115' },
  ],
};

export default secuencia;
