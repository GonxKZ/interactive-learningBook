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
