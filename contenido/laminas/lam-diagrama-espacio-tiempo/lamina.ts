import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const REGLAS: Cita = { recurso: 'lamport-1978-time-clocks', lugar: 'p. 2 y figura 1' };
const MARCAS: Cita = { recurso: 'lamport-1978-time-clocks', lugar: 'p. 3' };
const VECTORES: Cita = {
  recurso: '16_pap_1989_mattern_virtual_time_global_states_vector_clocks',
  lugar: '§7 y §8, pp. 7-9',
};

/** Los sucesos, las marcas y los vectores son los que imprime `ver.py tabla`. */
const piezas: readonly Pieza[] = [
  {
    id: 'norte',
    padre: null,
    nombre: 'La máquina del norte',
    categoria: 'ilustracion',
    queEs: 'Una línea de arriba abajo con lo que pasa en ella. Tiene tres sucesos.',
    porQue: 'Dentro de una máquina siempre se sabe qué fue antes. Basta con seguir su línea.',
    cita: REGLAS,
  },
  {
    id: 'norte/pregunta',
    padre: 'norte',
    nombre: 'Ana pregunta',
    categoria: 'observacion',
    queEs: 'Marca 1, vector (1, 0, 0).',
    porQue: 'Es lo primero que ocurre aquí, y todavía no se sabe nada de las otras dos.',
  },
  {
    id: 'norte/envio',
    padre: 'norte',
    nombre: 'Sale la copia de la pregunta',
    categoria: 'observacion',
    queEs: 'Marca 2, vector (2, 0, 0). El mensaje se lleva las dos cosas.',
    porQue: 'Sin ellas, el sur no podría poner a la llegada un número mayor.',
    cita: MARCAS,
  },
  {
    id: 'norte/errata',
    padre: 'norte',
    nombre: 'Ana corrige una errata',
    categoria: 'observacion',
    queEs: 'Marca 3, vector (3, 0, 0).',
    porQue: 'De aquí no sale ninguna flecha. Nadie más se entera, y es concurrente con casi todo.',
  },
  {
    id: 'sur',
    padre: null,
    nombre: 'La máquina del sur',
    categoria: 'ilustracion',
    queEs: 'Otra línea, con tres sucesos. Su reloj de cuarzo va atrasado, y aquí da lo mismo.',
    porQue:
      'La altura a la que se dibuja cada punto no significa nada. Solo cuentan las flechas y el orden en la línea.',
  },
  {
    id: 'sur/llegada',
    padre: 'sur',
    nombre: 'Llega la pregunta',
    categoria: 'observacion',
    queEs: 'Marca 3, vector (2, 1, 0).',
    porQue: 'El contador estaba a cero y el mensaje traía un 2, así que salta al 3.',
    termino: 'reloj-de-lamport',
    cita: MARCAS,
  },
  {
    id: 'sur/respuesta',
    padre: 'sur',
    nombre: 'Bea contesta',
    categoria: 'observacion',
    queEs: 'Marca 4, vector (2, 2, 0).',
    porQue:
      'El 2 de la primera casilla dice que ha visto la pregunta y no la errata, que es la tercera del norte.',
    termino: 'reloj-vectorial',
    cita: VECTORES,
  },
  {
    id: 'sur/envio',
    padre: 'sur',
    nombre: 'Sale la respuesta',
    categoria: 'observacion',
    queEs: 'Marca 5, vector (2, 3, 0).',
    porQue: 'Con ella viaja también lo que el sur sabe del norte.',
  },
  {
    id: 'este',
    padre: null,
    nombre: 'La máquina del este',
    categoria: 'ilustracion',
    queEs: 'La tercera línea. Nunca le llega nada directamente del norte.',
    porQue: 'Aun así acaba sabiendo de él, por lo que le cuenta el sur.',
  },
  {
    id: 'este/foto',
    padre: 'este',
    nombre: 'Caro sube una foto',
    categoria: 'observacion',
    queEs: 'Marca 1, vector (0, 0, 1).',
    porQue:
      'No le ha llegado nada y todavía no ha mandado nada. Es concurrente con todo lo del norte y lo del sur.',
  },
  {
    id: 'este/llegada',
    padre: 'este',
    nombre: 'Llega la respuesta',
    categoria: 'observacion',
    queEs: 'Marca 6, vector (2, 3, 2).',
    porQue: 'De golpe se entera de cinco sucesos, dos del norte y tres del sur.',
    cita: VECTORES,
  },
  {
    id: 'este/gracias',
    padre: 'este',
    nombre: 'Caro da las gracias',
    categoria: 'observacion',
    queEs: 'Marca 7, vector (2, 3, 3).',
    porQue: 'Su marca es la mayor. No quiere decir que lo haya visto todo, porque le falta la errata.',
  },
];

const lamina: Lamina = {
  id: 'lam-diagrama-espacio-tiempo',
  titulo: 'Quién ha podido influir en quién',
  pregunta: '¿De qué sucesos se puede llegar a cuáles siguiendo las líneas y las flechas?',
  piezas,
  relaciones: [
    {
      tipo: 'precede',
      desde: 'norte/pregunta',
      hacia: 'norte/envio',
      explicacion: 'Son de la misma máquina.',
    },
    { tipo: 'precede', desde: 'norte/envio', hacia: 'norte/errata', explicacion: 'Son de la misma máquina.' },
    {
      tipo: 'precede',
      desde: 'norte/envio',
      hacia: 'sur/llegada',
      explicacion: 'Un mensaje no puede llegar antes de salir. Es la única flecha que sale del norte.',
    },
    {
      tipo: 'precede',
      desde: 'sur/llegada',
      hacia: 'sur/respuesta',
      explicacion: 'Bea contesta después de leerla.',
    },
    { tipo: 'precede', desde: 'sur/respuesta', hacia: 'sur/envio', explicacion: 'Son de la misma máquina.' },
    {
      tipo: 'precede',
      desde: 'sur/envio',
      hacia: 'este/llegada',
      explicacion: 'Con este mensaje llega al este lo del sur y lo del norte.',
    },
    { tipo: 'precede', desde: 'este/foto', hacia: 'este/llegada', explicacion: 'Son de la misma máquina.' },
    {
      tipo: 'precede',
      desde: 'este/llegada',
      hacia: 'este/gracias',
      explicacion: 'Son de la misma máquina.',
    },
  ],
  recorridos: [
    {
      id: 'de-la-pregunta-a-las-gracias',
      titulo: 'De la pregunta a las gracias',
      pasos: [
        { pieza: 'norte/pregunta', texto: 'Marca 1. Se baja por la línea del norte.' },
        { pieza: 'norte/envio', texto: 'Marca 2. Se coge la flecha.' },
        { pieza: 'sur/llegada', texto: 'Marca 3. Se baja por la línea del sur.' },
        { pieza: 'sur/envio', texto: 'Marca 5. Otra flecha.' },
        { pieza: 'este/llegada', texto: 'Marca 6. Se baja por la del este.' },
        {
          pieza: 'este/gracias',
          texto:
            'Marca 7. Hay camino, así que la pregunta ocurre antes que las gracias, y la marca ha subido en cada paso.',
        },
      ],
    },
    {
      id: 'la-errata-se-queda-sola',
      titulo: 'De la errata a la respuesta no se puede ir',
      pasos: [
        { pieza: 'norte/errata', texto: 'Marca 3. No hay nada debajo y no sale ninguna flecha.' },
        {
          pieza: 'norte/envio',
          texto: 'La flecha salió antes. Para cogerla habría que subir, y eso no vale.',
        },
        {
          pieza: 'sur/respuesta',
          texto:
            'Tiene un 4 y no ha visto la errata. Los vectores lo dicen, (3, 0, 0) y (2, 2, 0) no se pueden ordenar.',
        },
      ],
    },
  ],
  omite: [
    'La hora a la que ocurrió cada cosa. Los puntos se podrían mover por su línea y el dibujo diría lo mismo, mientras ninguna flecha vuelva hacia arriba.',
    'Las copias que el norte y el sur le deben a los demás. En el foro de verdad, cada mensaje iría a las otras dos máquinas.',
  ],
  fuentes: [REGLAS, MARCAS, VECTORES],
};

export default lamina;
