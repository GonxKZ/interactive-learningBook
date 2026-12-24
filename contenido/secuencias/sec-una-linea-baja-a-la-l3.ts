import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-una-linea-baja-a-la-l3',
  titulo: 'Una línea llega de la memoria, baja a la L3 y vuelve a subir',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'l1',
      nombre: 'La L1 de datos',
      queEs: 'La del núcleo que pide la línea. Todo lo que guarda está también en la L2.',
    },
    {
      id: 'l2',
      nombre: 'La L2',
      queEs:
        'Del mismo núcleo. Es inclusiva, así que ninguna línea entra en la L1 sin quedarse también aquí.',
      termino: 'cache-inclusiva',
    },
    {
      id: 'l3',
      nombre: 'La L3',
      queEs: 'De los ocho núcleos. Solo recibe lo que echan las L2.',
      termino: 'cache-de-victimas',
    },
    {
      id: 'memoria',
      nombre: 'La memoria principal',
      queEs: 'Al empezar es la única que tiene la línea.',
    },
  ],
  intercambios: [
    {
      id: 'pregunta-l2',
      de: 'l1',
      a: 'l2',
      sale: 0,
      llega: 1,
      texto: 'dame la línea',
      explicacion: 'El núcleo ha leído un dato y la L1 no lo tiene.',
    },
    {
      id: 'pregunta-l3',
      de: 'l2',
      a: 'l3',
      sale: 1,
      llega: 2,
      texto: 'dame la línea',
      explicacion: 'La L2 tampoco. Pregunta en la L3, que es la última caché.',
    },
    {
      id: 'pregunta-memoria',
      de: 'l3',
      a: 'memoria',
      sale: 2,
      llega: 3,
      texto: 'dame la línea',
      explicacion:
        'No está, y la L3 mira además unas copias de las etiquetas de cada L2, por si la tuviera otro núcleo. Nadie la tiene.',
    },
    {
      id: 'llega-a-l2',
      de: 'memoria',
      a: 'l2',
      sale: 4,
      llega: 5,
      texto: '64 bytes',
      explicacion: 'La línea se guarda en la L2. En la L3 no se queda ninguna copia.',
    },
    {
      id: 'llega-a-l1',
      de: 'l2',
      a: 'l1',
      sale: 5,
      llega: 6,
      texto: '64 bytes',
      explicacion: 'Y otra copia en la L1, de donde lee el núcleo.',
    },
    {
      id: 'fuera-de-l1',
      de: 'l2',
      a: 'l1',
      sale: 8,
      llega: 9,
      texto: 'suéltala',
      explicacion:
        'La L2 necesita el sitio para otra línea. Como lo que está en la L1 tiene que estar en la L2, la copia de la L1 también se va.',
    },
    {
      id: 'baja',
      de: 'l2',
      a: 'l3',
      sale: 9,
      llega: 10,
      texto: '64 bytes, la víctima',
      explicacion: 'Aquí es donde la línea entra en la L3, al ser expulsada de la L2.',
    },
    {
      id: 'vuelve-a-pedirla',
      de: 'l2',
      a: 'l3',
      sale: 13,
      llega: 14,
      texto: 'dame la línea',
      explicacion: 'El núcleo vuelve a leer el mismo dato. No está en la L1 ni en la L2.',
    },
    {
      id: 'sube',
      de: 'l3',
      a: 'l2',
      sale: 15,
      llega: 16,
      texto: '64 bytes',
      explicacion:
        'La L3 la tiene, y el viaje se queda en unos 50 ciclos. Como solo la ha leído este núcleo, la suelta. Si la hubieran leído varios, se quedaría con una copia.',
    },
  ],
  actividades: [
    {
      id: 'en-la-l2',
      de: 'l2',
      desde: 5,
      hasta: 9,
      texto: 'La tiene',
      explicacion: 'Mientras tanto la L3 no la tiene, y ese sitio sirve para otra línea.',
      espera: false,
    },
    {
      id: 'en-la-l3',
      de: 'l3',
      desde: 10,
      hasta: 15,
      texto: 'La tiene',
      explicacion: 'Otros núcleos pueden echarla en cualquier momento, porque la L3 es de todos.',
      espera: false,
    },
  ],
  citas: [{ recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.6.3 y §2.6.4, p. 19' }],
};

export default secuencia;
