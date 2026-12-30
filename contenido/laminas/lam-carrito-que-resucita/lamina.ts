import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const DYNAMO = '16_pap_2007_decandia_dynamo_amazon_sosp';
const CRDT = '16_pap_2011_shapiro_preguica_baquero_zawirski_crdts_rr7506';
const RELOJES: Cita = { recurso: DYNAMO, lugar: '§4.4 y figura 3, pp. 6-7' };
const VUELVE: Cita = { recurso: DYNAMO, lugar: '§4.4, p. 6' };
const ETIQUETAS: Cita = { recurso: CRDT, lugar: '§3.3.5, pp. 28-29' };
const CARRITO: Cita = { recurso: CRDT, lugar: '§5.1, pp. 41-42' };

const piezas: readonly Pieza[] = [
  {
    id: 'relojes',
    padre: null,
    nombre: 'El carrito entero y un reloj',
    ingles: 'object versioning',
    categoria: 'ilustracion',
    queEs: 'Como en Dynamo. De cada versión se guarda cómo quedó el carrito y qué versiones había visto.',
    porQue:
      'El almacén no sabe qué hay dentro, y con los relojes le basta para saber cuáles se pueden tirar.',
    termino: 'reloj-vectorial',
    cita: RELOJES,
  },
  {
    id: 'relojes/antes',
    padre: 'relojes',
    nombre: 'Libro y lámpara, con reloj A2',
    categoria: 'ilustracion',
    queEs: 'Lo que leyeron los dos aparatos antes de que se cortara la red.',
    porQue: 'La máquina A lo ha cambiado dos veces, y por eso hay un 2 en su casilla.',
    cita: RELOJES,
  },
  {
    id: 'relojes/movil',
    padre: 'relojes',
    nombre: 'Lámpara, con reloj A2 B1',
    categoria: 'ilustracion',
    queEs: 'El móvil ha quitado el libro, y su cambio ha pasado por la máquina B.',
    porQue: 'Que hubo un libro no está escrito en ningún sitio. Solo falta.',
    cita: RELOJES,
  },
  {
    id: 'relojes/portatil',
    padre: 'relojes',
    nombre: 'Libro, lámpara y taza, con reloj A2 C1',
    categoria: 'ilustracion',
    queEs: 'El portátil ha puesto una taza, y su cambio ha pasado por la máquina C.',
    porQue: 'El libro sigue porque el portátil no lo ha tocado. Mirando el carrito, eso no se nota.',
    cita: RELOJES,
  },
  {
    id: 'relojes/union',
    padre: 'relojes',
    nombre: 'Libro, lámpara y taza, con reloj A3 B1 C1',
    categoria: 'implementacion',
    queEs: 'Lo que escribe la tienda después de leer las dos versiones y unirlas.',
    porQue: 'Su reloj incluye a los dos, así que las sustituye en todas las máquinas, con el libro dentro.',
    termino: 'reconciliacion-semantica',
    cita: VUELVE,
  },
  {
    id: 'etiquetas',
    padre: null,
    nombre: 'Cada cosa con su etiqueta',
    ingles: 'observed-remove set',
    categoria: 'implementacion',
    queEs:
      'Lo mismo con un conjunto con etiquetas. Se guarda qué altas se han hecho y cuáles se han quitado.',
    porQue: 'Así lo que se ha quitado queda dicho, y la otra copia se entera.',
    termino: 'conjunto-con-etiquetas',
    cita: ETIQUETAS,
  },
  {
    id: 'etiquetas/antes',
    padre: 'etiquetas',
    nombre: 'Libro A1 y lámpara A2',
    categoria: 'ilustracion',
    queEs: 'Las mismas dos cosas, cada una con el nombre de quien la puso y un número.',
    porQue: 'Si se volviera a poner el libro llevaría otra etiqueta, y no se confundiría con este.',
    cita: ETIQUETAS,
  },
  {
    id: 'etiquetas/movil',
    padre: 'etiquetas',
    nombre: 'Se quita la A1',
    categoria: 'ilustracion',
    queEs: 'El móvil apunta que la etiqueta A1 se ha quitado.',
    porQue: 'Quita esa alta y ninguna otra. Un libro que se añada a la vez en otra parte se salvaría.',
    sinElla: 'La otra copia tendría un libro y no sabría que aquí se había borrado.',
    termino: 'lapida',
    cita: ETIQUETAS,
  },
  {
    id: 'etiquetas/portatil',
    padre: 'etiquetas',
    nombre: 'Se añade la taza C1',
    categoria: 'ilustracion',
    queEs: 'El portátil hace un alta nueva. Las otras dos etiquetas las tiene igual que antes.',
    porQue: 'La del libro sigue siendo la A1, y por eso se verá que es la misma que se quitó en el móvil.',
    cita: ETIQUETAS,
  },
  {
    id: 'etiquetas/mezcla',
    padre: 'etiquetas',
    nombre: 'Lámpara A2 y taza C1',
    categoria: 'implementacion',
    queEs: 'Las altas de los dos, menos las quitadas por cualquiera de los dos.',
    porQue: 'La tienda no ha tenido que decidir nada. Las dos copias hacen esta cuenta y les sale lo mismo.',
    termino: 'crdt',
    cita: CARRITO,
  },
];

const lamina: Lamina = {
  id: 'lam-carrito-que-resucita',
  titulo: 'El libro que vuelve al carrito, y el que no',
  pregunta: 'Los dos aparatos han hecho lo mismo en las dos mitades. ¿Por qué en una reaparece el libro?',
  piezas,
  relaciones: [
    {
      tipo: 'precede',
      desde: 'relojes/antes',
      hacia: 'relojes/movil',
      explicacion: 'El móvil parte del reloj A2 y añade la casilla de B.',
    },
    {
      tipo: 'precede',
      desde: 'relojes/antes',
      hacia: 'relojes/portatil',
      explicacion: 'El portátil parte también de A2 y añade la de C.',
    },
    {
      tipo: 'compite',
      desde: 'relojes/movil',
      hacia: 'relojes/portatil',
      explicacion: 'Ninguno de los dos relojes incluye al otro, así que el almacén guarda las dos versiones.',
    },
    {
      tipo: 'alimenta',
      desde: 'relojes/movil',
      hacia: 'relojes/union',
      explicacion: 'Aporta la lámpara. Que faltaba un libro se pierde aquí.',
    },
    {
      tipo: 'alimenta',
      desde: 'relojes/portatil',
      hacia: 'relojes/union',
      explicacion: 'Aporta la lámpara, la taza y el libro.',
    },
    {
      tipo: 'precede',
      desde: 'etiquetas/antes',
      hacia: 'etiquetas/movil',
      explicacion: 'El móvil ve la etiqueta A1 y es la que quita.',
    },
    {
      tipo: 'precede',
      desde: 'etiquetas/antes',
      hacia: 'etiquetas/portatil',
      explicacion: 'El portátil tiene las dos etiquetas y no las toca.',
    },
    {
      tipo: 'alimenta',
      desde: 'etiquetas/movil',
      hacia: 'etiquetas/mezcla',
      explicacion:
        'Aporta que la A1 está quitada, y con eso el libro se va también de la copia del portátil.',
    },
    {
      tipo: 'alimenta',
      desde: 'etiquetas/portatil',
      hacia: 'etiquetas/mezcla',
      explicacion: 'Aporta la taza.',
    },
    {
      tipo: 'equivale',
      desde: 'relojes/antes',
      hacia: 'etiquetas/antes',
      explicacion: 'En las dos mitades se empieza con lo mismo en el carrito.',
    },
  ],
  recorridos: [
    {
      id: 'con-relojes',
      titulo: 'Uniendo carritos',
      pasos: [
        { pieza: 'relojes/antes', texto: 'Los dos aparatos ven un libro y una lámpara, y se corta la red.' },
        { pieza: 'relojes/movil', texto: 'En el móvil se quita el libro.' },
        { pieza: 'relojes/portatil', texto: 'En el portátil se pone una taza. El libro sigue ahí.' },
        { pieza: 'relojes/union', texto: 'Vuelve la red, la tienda une los dos, y el libro está otra vez.' },
      ],
    },
    {
      id: 'con-etiquetas',
      titulo: 'Mezclando etiquetas',
      pasos: [
        { pieza: 'etiquetas/antes', texto: 'Las mismas dos cosas, con A1 y A2.' },
        { pieza: 'etiquetas/movil', texto: 'Se quita el libro, que es apuntar la A1 como quitada.' },
        { pieza: 'etiquetas/portatil', texto: 'Se añade la taza, con la C1.' },
        { pieza: 'etiquetas/mezcla', texto: 'La A1 está quitada en una de las dos, y no vuelve.' },
      ],
    },
  ],
  omite: [
    'Las tres copias de cada versión. Aquí se ve una de cada una.',
    'Las cantidades. En el carrito del artículo cada línea lleva también cuántos se quieren.',
  ],
  fuentes: [RELOJES, ETIQUETAS, CARRITO],
};

export default lamina;
