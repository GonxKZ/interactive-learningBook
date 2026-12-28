/**
 * Cómo se llama cada pieza que se puede tocar en la película, y qué es. Las de la memoria son las de su lámina, con sus
 * fuentes; aquí solo se escriben las que hay antes de llegar a ella y después de pasarla.
 */
import lamina from '#contenido/laminas/lam-organizacion-de-la-dram/lamina.ts';

export interface Nombre {
  readonly nombre: string;
  readonly queEs: string;
}

const PROPIAS: Readonly<Record<string, Nombre>> = {
  armarios: {
    nombre: 'Armarios de servidores',
    queEs: 'Miden dos metros y tienen 42 huecos. Lo que lleva cada uno dentro es inventado.',
  },
  mesa: {
    nombre: 'Mesa',
    queEs:
      'Mide un metro setenta de ancho. Al final de la bajada se ven cosas más de mil millones de veces más pequeñas.',
  },
  suelo: {
    nombre: 'Suelo de losas',
    queEs: 'Las losas se levantan. Por los agujeros de algunas sube el aire frío para los armarios.',
  },
  pared: { nombre: 'Pared', queEs: 'Cierra la sala por detrás.' },
  bandejas: { nombre: 'Bandeja de cables', queEs: 'Lleva los cables de la sala por encima de los armarios.' },
  taburete: { nombre: 'Taburete', queEs: 'Para quien se siente a escribir la siguiente línea.' },
  taza: {
    nombre: 'Taza de café',
    queEs: 'Está para que te hagas una idea del tamaño de lo que hay al lado.',
  },
  cuaderno: { nombre: 'Cuaderno', queEs: 'Tiene los renglones y le falta todo lo demás.' },
  lapiz: {
    nombre: 'Lápiz',
    queEs: 'Por dentro lleva grafito, que es carbono. En la tabla periódica, el silicio está justo debajo.',
  },
  raton: {
    nombre: 'Ratón',
    queEs: 'Avisa de cuánto se ha movido y de qué botones se pulsan. Aquí no hace falta.',
  },
  disipador: { nombre: 'Disipador y ventilador', queEs: 'Pasan al aire el calor del procesador.' },
  regulador: {
    nombre: 'Regulador de tensión',
    queEs:
      'Transistores, bobinas y condensadores que bajan la tensión de la fuente hasta la que usa el procesador.',
  },
  alimentacion: {
    nombre: 'Toma de corriente de la placa',
    queEs: 'Aquí se enchufa la fuente de alimentación.',
  },
  'chip-de-la-placa': {
    nombre: 'Chip de la placa',
    queEs: 'Conecta el procesador con lo que va más despacio, como los discos y muchos de los puertos.',
  },
  puertos: { nombre: 'Puertos', queEs: 'Por ellos se enchufa lo de fuera: el teclado, la pantalla, la red.' },
  ranuras: {
    nombre: 'Ranuras de expansión',
    queEs: 'Aquí se pincha la tarjeta gráfica. Este ordenador no lleva ninguna.',
  },
  pila: { nombre: 'Pila', queEs: 'Mantiene en hora el reloj cuando el ordenador está desenchufado.' },
  pasivos: {
    nombre: 'Condensadores y resistencias',
    queEs: 'Van soldados a la placa. Muchos de los condensadores están para que la tensión no dé tirones.',
  },
  pantalla: {
    nombre: 'Pantalla',
    queEs: 'Enseña lo que escriben los programas. Se apoya en la tapa de la caja.',
  },
  teclado: { nombre: 'Teclado', queEs: 'Avisa a la placa de cada tecla que baja y de cada una que sube.' },
  intro: { nombre: 'Tecla Intro', queEs: 'Sigue abajo. No sube hasta que la frase está en la pantalla.' },
  cable: {
    nombre: 'Cable del teclado',
    queEs: 'Lleva hasta la placa el aviso de que se ha pulsado una tecla.',
  },
  caja: { nombre: 'Caja', queEs: 'Guarda la placa, la fuente y el disco.' },
  fuente: {
    nombre: 'Fuente de alimentación',
    queEs: 'Convierte la corriente del enchufe en las tensiones que pide la placa.',
  },
  disco: { nombre: 'Disco', queEs: 'Conserva los archivos cuando no hay corriente. La memoria no puede.' },
  placa: { nombre: 'Placa base', queEs: 'Une las demás piezas con pistas de cobre.' },
  procesador: {
    nombre: 'Procesador',
    queEs: 'Ejecuta el programa. Pide la frase a la memoria porque no la tiene en ninguna de sus cachés.',
  },
  pistas: {
    nombre: 'Pistas de la memoria',
    queEs: 'Unen el procesador con el módulo. Por unas van las órdenes y por otras, los datos.',
  },
  zocalo: { nombre: 'Zócalo', queEs: 'Sujeta la pieza que se pincha en él y la conecta con la placa.' },
  puerta: {
    nombre: 'Puerta del transistor',
    queEs: 'Está hundida en el silicio. Cuando tiene tensión, abre un paso por debajo.',
  },
  oxido: {
    nombre: 'Óxido de la puerta',
    queEs: 'Separa la puerta del silicio para que no se toquen. Lo gruesa que es esta capa es ilustración.',
  },
  cristal: {
    nombre: 'Cristal de silicio',
    queEs: 'Cada átomo está unido a otros cuatro, y así en todas direcciones.',
  },
  electron: {
    nombre: 'Electrón',
    queEs: 'Lleva carga del condensador a la línea de bit. Se dibuja, más o menos, uno de cada cien.',
  },
};

export const NOMBRES: Readonly<Record<string, Nombre>> = {
  ...Object.fromEntries(lamina.piezas.map(({ id, nombre, queEs }) => [id, { nombre, queEs }])),
  ...PROPIAS,
};
