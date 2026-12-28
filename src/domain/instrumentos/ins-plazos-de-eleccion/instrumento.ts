/**
 * Cuánto azar hace falta en los plazos para que haya líder pronto. Cada paso es un mandato entero: se presenta quien se cansa
 * de esperar, los votos se reparten y, si no gana nadie, hay otro. El lector cambia de dónde sale el plazo.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  Escenario,
  Mesa,
  Motor,
  PiezaViva,
  RelacionViva,
  Transicion,
} from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import {
  empezar,
  haAcabado,
  MAQUINAS,
  MARGENES,
  MAYORIA,
  MEDIDAS,
  PLAZO,
  quienManda,
  sinLider,
  TOPE,
  unMandato,
  VIAJE,
} from './elecciones.ts';
import type { Eleccion, Mandato, Maquina, Margen } from './elecciones.ts';

export interface Configuracion {
  readonly margen: Margen;
  /** Cada una da otros plazos y otros viajes. */
  readonly semilla: number;
}

export interface Estado {
  readonly semilla: number;
  readonly eleccion: Eleccion;
}

export type Accion =
  /** Lo que pasa en el mandato siguiente. */
  | { readonly tipo: 'sigue' }
  /** Otra elección, con plazos sacados de otro sitio. */
  | { readonly tipo: 'margen'; readonly margen: Margen }
  /** Otra elección, con los plazos sacados del mismo sitio. */
  | { readonly tipo: 'otra' };

interface Recuento {
  readonly numero: number;
  readonly votos: readonly { readonly quien: Maquina; readonly cuantos: number }[];
  readonly gana: Maquina | null;
  /** Milisegundos sin líder cuando acaba. */
  readonly tiempo: number;
}

export type Suceso =
  | (Recuento & {
      readonly tipo: 'mandato';
      readonly de: 'sigue' | 'margen' | 'otra';
      readonly margen: Margen;
    })
  | { readonly tipo: 'ya-hay'; readonly quien: Maquina }
  | { readonly tipo: 'se-deja' };

const sinDecimales = escritor({ maximumFractionDigits: 0 });
export const enMs = (ms: number): string => `${sinDecimales(ms)}\u00A0ms`;
export const NOMBRE: Readonly<Record<Maquina, string>> = { s2: 'S2', s3: 'S3', s4: 'S4', s5: 'S5' };
export const deCuantoACuanto = (margen: Margen): string => `${PLAZO} a ${PLAZO + margen}\u00A0ms`;

const conComas = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;

const contar = (eleccion: Eleccion, { numero, candidatas, gana }: Mandato): Recuento => ({
  numero,
  votos: candidatas.map(({ quien, votos }) => ({ quien, cuantos: votos })),
  gana: gana?.quien ?? null,
  tiempo: sinLider(eleccion),
});

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function seguir(estado: Estado, de: 'sigue' | 'margen' | 'otra'): Transicion<Estado, Suceso> {
  const eleccion = unMandato(estado.eleccion);
  const ultimo = eleccion.mandatos.at(-1);
  return {
    estado: { ...estado, eleccion },
    sucesos:
      ultimo === undefined
        ? [{ tipo: 'se-deja' }]
        : [{ tipo: 'mandato', de, margen: eleccion.margen, ...contar(eleccion, ultimo) }],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { eleccion, semilla } = estado;
  switch (accion.tipo) {
    case 'sigue': {
      const quien = quienManda(eleccion);
      if (quien !== null) return { estado, sucesos: [{ tipo: 'ya-hay', quien }] };
      return haAcabado(eleccion) ? { estado, sucesos: [{ tipo: 'se-deja' }] } : seguir(estado, 'sigue');
    }
    case 'margen':
      return seguir({ semilla, eleccion: empezar(accion.margen, semilla) }, 'margen');
    case 'otra':
      return seguir({ semilla: semilla + 1, eleccion: empezar(eleccion.margen, semilla + 1) }, 'otra');
  }
}

/* — Lo que se cuenta ————————————————————————————————————————————————————————— */

const vecesUnVoto = (cuantos: number): string => (cuantos === 1 ? 'un voto' : `${cuantos} votos`);

function contarlo({ numero, votos, gana, tiempo }: Recuento): string {
  const [primera] = votos;
  if (votos.length === 1 && primera !== undefined)
    return gana === null
      ? `En el mandato ${numero} se presenta ${NOMBRE[primera.quien]} y no llega a tener tres votos.`
      : `En el mandato ${numero} se presenta ${NOMBRE[primera.quien]} y gana antes de que se canse otra. Han sido ${enMs(tiempo)} sin líder.`;
  const quienes = `En el mandato ${numero} se presentan ${conComas(votos.map(({ quien }) => NOMBRE[quien]))}.`;
  if (gana !== null)
    return `${quienes} Aun así, ${NOMBRE[gana]} consigue tres votos. Han sido ${enMs(tiempo)} sin líder.`;
  return votos.every(({ cuantos }) => cuantos === 1)
    ? `${quienes} Cada una se ha votado a sí misma y no gana nadie.`
    : `${quienes} Tienen ${conComas(votos.map(({ cuantos }) => vecesUnVoto(cuantos)))}, por ese orden, y hacen falta tres.`;
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

function examinarMaquina({ eleccion }: Estado, quien: Maquina): PiezaViva {
  const { espera } = eleccion.servidores[quien];
  const ultimo = eleccion.mandatos.at(-1);
  const suya = ultimo?.candidatas.find((una) => una.quien === quien);
  const votada = ultimo?.peticiones.find(({ a, vota }) => a === quien && vota)?.de;
  const relaciones: readonly RelacionViva[] =
    votada === undefined
      ? []
      : [
          {
            tipo: 'alimenta',
            hacia: votada,
            explicacion: `Le ha dado su voto, el único que tiene en este mandato.`,
          },
        ];
  return {
    id: quien,
    padre: null,
    nombre: NOMBRE[quien],
    valor:
      quienManda(eleccion) === quien
        ? `líder, con ${MAYORIA} votos`
        : suya !== undefined
          ? `se ha presentado, ${vecesUnVoto(suya.votos)}`
          : votada !== undefined
            ? `ha votado a ${NOMBRE[votada]}`
            : 'espera',
    explicacion: `Ha puesto un plazo que se le acaba ${enMs(Math.max(0, espera.vence - eleccion.ahora))} después de este momento. Si antes oye al líder o le da el voto a otra, saca otro nuevo.`,
    partes: [],
    relaciones,
  };
}

const loQueTarda = (margen: Margen): string => {
  const { mitad } = MEDIDAS[margen];
  return mitad === null ? 'más de 10\u00A0s' : enMs(mitad);
};

function examinarMargen(margen: Margen): PiezaViva {
  return {
    id: `margen/${margen}`,
    padre: 'margen',
    nombre: `De ${deCuantoACuanto(margen)}`,
    valor: loQueTarda(margen),
    explicacion: `En el programa del capítulo, la mitad de las pruebas tardó menos de eso en tener líder. En el ${MEDIDAS[margen].primera}\u00A0% ganó la primera que se presentó.`,
    partes: [],
    relaciones: [],
  };
}

function examinarMandato(mandato: Mandato): PiezaViva {
  const { numero, candidatas, gana } = mandato;
  return {
    id: `mandato-${numero}`,
    padre: 'mandatos',
    nombre: `Mandato ${numero}`,
    valor: `${candidatas.map(({ quien, votos }) => `${NOMBRE[quien]} ${votos}`).join(', ')}${gana === null ? '' : `, gana ${NOMBRE[gana.quien]}`}`,
    explicacion:
      gana === null
        ? 'Ninguna ha llegado a tres, que es más de la mitad de cinco. La que se ha apagado también cuenta.'
        : 'Ha llegado a tres, que es más de la mitad de cinco, y avisa enseguida a las demás.',
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { eleccion } = estado;
  if (id === 'margen')
    return {
      id,
      padre: null,
      nombre: 'De dónde sale el plazo',
      valor: deCuantoACuanto(eleccion.margen),
      explicacion:
        'Cada máquina saca su plazo al azar entre esos dos números, y saca otro cada vez que oye algo que vale.',
      partes: MARGENES.map((margen) => `margen/${margen}`),
      relaciones: [],
    };
  if (id === 'mandatos')
    return {
      id,
      padre: null,
      nombre: 'Los mandatos',
      valor:
        eleccion.mandatos.length === 0 ? 'ninguno todavía' : `han hecho falta ${eleccion.mandatos.length}`,
      explicacion:
        'Cada vez que alguien se presenta sube el número en uno. En la torre de cada mandato, un cuadro es un voto.',
      partes: eleccion.mandatos.map(({ numero }) => `mandato-${numero}`),
      relaciones: [],
    };
  if (id === 'lider') {
    const quien = quienManda(eleccion);
    return {
      id,
      padre: null,
      nombre: 'El líder',
      valor:
        quien === null
          ? `ninguno, desde hace ${enMs(sinLider(eleccion))}`
          : `${NOMBRE[quien]}, a los ${enMs(sinLider(eleccion))}`,
      explicacion: 'Mientras no hay líder, el grupo no puede aceptar nada nuevo.',
      partes: [],
      relaciones:
        quien === null
          ? []
          : [
              {
                tipo: 'equivale',
                hacia: quien,
                explicacion: 'Ha conseguido tres votos en el mismo mandato.',
              },
            ],
    };
  }
  const maquina = MAQUINAS.find((una) => una === id);
  if (maquina !== undefined) return examinarMaquina(estado, maquina);
  const margen = MARGENES.find((uno) => `margen/${uno}` === id);
  if (margen !== undefined) return examinarMargen(margen);
  const mandato = eleccion.mandatos.find(({ numero }) => `mandato-${numero}` === id);
  return mandato === undefined ? null : examinarMandato(mandato);
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-plazos-de-eleccion',
  iniciar: ({ margen, semilla }) => ({ semilla, eleccion: empezar(margen, semilla) }),
  reducir,
  siguiente: ({ eleccion }) => (haAcabado(eleccion) ? null : { tipo: 'sigue' }),
  describir: (accion, { eleccion }) => {
    switch (accion.tipo) {
      case 'sigue':
        return `Lo que pasa en el mandato ${(eleccion.mandatos.at(-1)?.numero ?? 1) + 1}`;
      case 'margen':
        return `Plazos de ${deCuantoACuanto(accion.margen)}`;
      case 'otra':
        return 'Saca otros plazos';
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'mandato':
        return {
          texto: `${suceso.de === 'margen' ? `Con plazos de ${deCuantoACuanto(suceso.margen)}. ` : suceso.de === 'otra' ? 'Con otros plazos. ' : ''}${contarlo(suceso)}`,
          categoria: 'ilustracion',
        };
      case 'ya-hay':
        return { texto: `Ya hay líder, y es ${NOMBRE[suceso.quien]}.` };
      case 'se-deja':
        return { texto: `Van más de ${enMs(TOPE)} sin líder, y aquí se deja.` };
    }
  },
  piezas: () => [...MAQUINAS, 'margen', 'mandatos', 'lider'],
  examinar,
  invariantes: [
    {
      nombre: 'en un mandato no ganan dos',
      seCumple: ({ eleccion }) =>
        eleccion.mandatos.every(
          ({ candidatas }) => candidatas.filter(({ votos }) => votos >= MAYORIA).length < 2,
        ),
    },
    {
      nombre: 'cada máquina vota una sola vez en cada mandato',
      seCumple: ({ eleccion }) =>
        eleccion.mandatos.every(({ candidatas, peticiones }) =>
          MAQUINAS.every(
            (maquina) =>
              peticiones.filter(({ a, vota }) => a === maquina && vota).length +
                candidatas.filter(({ quien }) => quien === maquina).length <
              2,
          ),
        ),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const cuantosMandatos = ({ eleccion }: Estado): number => eleccion.mandatos.length;

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'cinco-milisegundos',
    titulo: 'Cinco milisegundos de margen',
    invitacion:
      'El líder se ha apagado. Mira cuántas se presentan antes de que les llegue la petición de otra. Después cambia de dónde sale el plazo.',
    configuracion: { margen: 5, semilla: 6 },
    horizonte: 10,
    fotogramas: [1, 5, 9],
    prediccion: {
      pregunta: '¿Cuántos mandatos harán falta si los plazos se llevan cinco milisegundos como mucho?',
      opciones: ['Uno', 'De dos a cinco', 'Más de cinco'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => (cuantosMandatos(estado) === 1 ? 0 : cuantosMandatos(estado) <= 5 ? 1 : 2),
      explicacion: ([{ estado }]) =>
        `Han hecho falta ${cuantosMandatos(estado)}, y ${enMs(sinLider(estado.eleccion))}. Un mensaje tarda entre ${VIAJE.desde} y ${VIAJE.hasta} milisegundos, así que cuando llega la petición de la primera casi todas las demás ya se han presentado y se han votado a sí mismas.`,
    },
  },
  {
    id: 'ciento-cincuenta',
    titulo: 'Ciento cincuenta de margen',
    invitacion:
      'Es lo que recomiendan los autores. Mira cuánto le sobra a la primera, y saca otros plazos para ver si alguna vez falla.',
    configuracion: { margen: 150, semilla: 14 },
    horizonte: 6,
    fotogramas: [0, 1],
    prediccion: {
      pregunta: '¿Le da tiempo a ganar a la primera que se presente si los plazos salen entre 150 y 300?',
      opciones: ['No, se le presentan otras', 'Sí'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => (cuantosMandatos(estado) === 1 ? 1 : 0),
      explicacion: ([{ estado }]) =>
        `Ha ganado a los ${enMs(sinLider(estado.eleccion))} de apagarse la otra. En el programa del capítulo pasa en ${MEDIDAS[150].primera} de cada cien pruebas.`,
    },
  },
  {
    id: 'sin-azar',
    titulo: 'Todas lo mismo',
    invitacion: 'Las cuatro esperan 150 milisegundos justos. Sigue unos cuantos mandatos.',
    configuracion: { margen: 0, semilla: 1 },
    horizonte: 6,
    fotogramas: [1, 3, 6],
    prediccion: {
      pregunta: '¿Hay líder al cabo de seis mandatos si todas esperan lo mismo?',
      opciones: ['Sí, tarde o temprano una se adelanta', 'No'],
      segun: 'esta-historia',
      hastaElHorizonte: true,
      correcta: ([{ estado }]) => (quienManda(estado.eleccion) === null ? 1 : 0),
      explicacion: ([{ estado }]) =>
        `Van ${cuantosMandatos(estado)} y sigue sin haberlo. Todas se presentan casi a la vez, vuelven a esperar lo mismo y se presentan otra vez casi a la vez.`,
    },
  },
  {
    id: 'dos-y-dos',
    titulo: 'Dos y dos',
    invitacion: 'Con veinticinco de margen a veces gana la primera y a veces no. Mira de quién es cada voto.',
    configuracion: { margen: 25, semilla: 7 },
    horizonte: 6,
    fotogramas: [1, 3, 4],
  },
];

export const mesaDeLosPlazos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-plazos-de-eleccion',
    titulo: 'Cuatro que se cansan de esperar',
    resumen: 'El líder se ha apagado. Tú decides de dónde sale el plazo de cada una, y ellas votan.',
    representa: [
      'Las reglas de Raft para elegir líder: el plazo al azar, el mandato que sube y un voto por máquina y mandato.',
      `Los mensajes, que tardan entre ${VIAJE.desde} y ${VIAJE.hasta} milisegundos, como en el programa del capítulo.`,
      'Lo que tardó cada margen en mil pruebas de ese programa, y en cien si no hay margen.',
    ],
    omite: [
      'La comparación de los registros. Las cuatro tienen lo mismo apuntado, así que cualquiera puede ganar.',
      'Los mensajes que se pierden. Con ellos tardaría más.',
      'Una red en la que unos mensajes tardan mucho más que otros. Eso también separa a las que se presentan.',
    ],
    fuentes: [{ recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus', lugar: '§5.2 y §9.3' }],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeLosPlazos);
