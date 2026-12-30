/**
 * Unos cuantos punteros y lo que hay al otro lado: los dos contadores del bloque, el objeto y la memoria que sigue pedida.
 *
 * El lector copia, suelta y pregunta. Destruir y devolver no las pide nadie: pasan solas cuando una cuenta llega a cero, y
 * hasta que no acaban no se puede hacer otra cosa.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  acabados,
  bytesDelObjeto,
  cuentasDe,
  nodoDe,
  pedidoDe,
  pendiente,
  perdida,
  punteroDe,
} from './cuentas.ts';
import type { Accion, Configuracion, Estado, IdNodo, Nodo, Puntero, Suceso } from './estado.ts';
import { examinar, primerNivel } from './piezas.ts';
import { describirAccion, narrar } from './textos.ts';

const nacer = (id: IdNodo): Nodo => ({ id, vive: true, objeto: true, bloque: true });

function iniciar(configuracion: Configuracion): Estado {
  const vacio = { ...configuracion, muriendo: [], respuesta: null, devueltos: [] };
  if (configuracion.montaje === 'una') {
    return {
      ...vacio,
      nodos: [nacer('textura')],
      punteros: [
        { id: 'p', nombre: 'p', clase: 'dueno', en: null, lleva: 'textura' },
        { id: 'q', nombre: 'q', clase: 'dueno', en: null, lleva: null },
        { id: 'w', nombre: 'w', clase: 'observador', en: null, lleva: null },
      ],
    };
  }
  return {
    ...vacio,
    nodos: [nacer('a'), nacer('b')],
    punteros: [
      { id: 'a', nombre: 'a', clase: 'dueno', en: null, lleva: 'a' },
      { id: 'b', nombre: 'b', clase: 'dueno', en: null, lleva: 'b' },
      { id: 'a-otro', nombre: 'a->otro', clase: 'dueno', en: 'a', lleva: 'b' },
      { id: 'b-otro', nombre: 'b->otro', clase: configuracion.vuelta, en: 'b', lleva: 'a' },
    ],
  };
}

const conPuntero = (estado: Estado, cual: string, lleva: IdNodo | null): Estado => ({
  ...estado,
  respuesta: null,
  punteros: estado.punteros.map((uno) => (uno.id === cual ? { ...uno, lleva } : uno)),
});

const conNodo = (estado: Estado, cual: IdNodo, cambio: Partial<Nodo>, bytes: number | null): Estado => ({
  ...estado,
  nodos: estado.nodos.map((uno) => (uno.id === cual ? { ...uno, ...cambio } : uno)),
  devueltos: bytes === null ? estado.devueltos : [...estado.devueltos, bytes],
});

function destruir(estado: Estado, cual: IdNodo): Transicion<Estado, Suceso> {
  const suyo = estado.punteros.find(({ en }) => en === cual);
  const devuelve = estado.pedida === 'aparte' ? bytesDelObjeto(cual) : null;
  const soltado = suyo === undefined ? estado : conPuntero(estado, suyo.id, null);
  const muerto = conNodo(soltado, cual, { vive: false, objeto: devuelve === null }, devuelve);
  const despues = acabados({ ...muerto, muriendo: [...estado.muriendo, cual] });
  const queda = nodoDe(despues, cual);
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'destruido',
        nodo: cual,
        dentro: suyo?.nombre ?? null,
        acabado: !despues.muriendo.includes(cual),
        suelta:
          suyo === undefined || suyo.lleva === null
            ? null
            : { nombre: suyo.nombre, clase: suyo.clase, nodo: suyo.lleva },
        devuelve,
        esperan: queda === undefined ? 0 : pedidoDe(despues, queda),
        observadores: cuentasDe(despues, cual).observadores,
      },
    ],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const no = (motivo: string): Transicion<Estado, Suceso> => ({
    estado,
    sucesos: [{ tipo: 'no-procede', motivo }],
  });
  const solo = pendiente(estado);
  if (accion.tipo === 'destruir' || accion.tipo === 'devolver') {
    if (solo?.tipo !== accion.tipo || solo.cual !== accion.cual) {
      return no(
        accion.tipo === 'destruir'
          ? 'Nadie lo destruye mientras tenga algún dueño.'
          : 'Esa memoria todavía hace falta, o ya se ha devuelto.',
      );
    }
    if (accion.tipo === 'destruir') return destruir(estado, accion.cual);
    const nodo = nodoDe(estado, accion.cual);
    const bytes = nodo === undefined ? 0 : pedidoDe(estado, nodo);
    const sin = conNodo(estado, accion.cual, { objeto: false, bloque: false }, bytes);
    return {
      estado: acabados({ ...sin, muriendo: estado.muriendo.filter((uno) => uno !== accion.cual) }),
      sucesos: [{ tipo: 'devuelto', nodo: accion.cual, bytes, soloElBloque: nodo?.objeto === false }],
    };
  }
  if (solo !== null) return no('Antes tiene que acabar lo que se ha puesto en marcha.');
  switch (accion.tipo) {
    case 'soltar': {
      const suyo = punteroDe(estado, accion.cual);
      if (suyo === undefined || suyo.lleva === null) return no('Ese puntero ya está vacío.');
      const despues = conPuntero(estado, suyo.id, null);
      return {
        estado: despues,
        sucesos: [
          {
            tipo: 'soltado',
            cual: suyo.nombre,
            nodo: suyo.lleva,
            clase: suyo.clase,
            cuentas: cuentasDe(despues, suyo.lleva),
          },
        ],
      };
    }
    case 'copiar': {
      const [desde, a] = [punteroDe(estado, accion.desde), punteroDe(estado, accion.a)];
      if (desde === undefined || a === undefined || desde.lleva === null || desde.clase !== 'dueno') {
        return no('No hay ningún dueño que copiar.');
      }
      if (a.lleva !== null) return no(`Suelta antes lo que lleva \`${a.nombre}\`.`);
      const despues = conPuntero(estado, a.id, desde.lleva);
      return {
        estado: despues,
        sucesos: [
          {
            tipo: 'copiado',
            desde: desde.nombre,
            a: a.nombre,
            nodo: desde.lleva,
            clase: a.clase,
            cuentas: cuentasDe(despues, desde.lleva),
          },
        ],
      };
    }
    case 'preguntar': {
      const [con, a] = [punteroDe(estado, accion.con), punteroDe(estado, accion.a)];
      if (con === undefined || a === undefined || con.clase !== 'observador' || con.lleva === null) {
        return no('Todavía no hay nadie que mire.');
      }
      if (a.lleva !== null || a.clase !== 'dueno') return no(`Suelta antes lo que lleva \`${a.nombre}\`.`);
      const hay = nodoDe(estado, con.lleva)?.vive === true;
      return {
        estado: { ...conPuntero(estado, a.id, hay ? con.lleva : null), respuesta: hay ? 'sigue' : 'nadie' },
        sucesos: [{ tipo: 'contestado', con: con.nombre, a: a.nombre, nodo: con.lleva, hay }],
      };
    }
  }
}

/** Lo que puede hacer el lector ahora, empezando por soltar. */
function opciones(estado: Estado): readonly Accion[] {
  const { punteros, montaje, respuesta } = estado;
  const lleno = ({ lleva }: Puntero): boolean => lleva !== null;
  const variables = punteros.filter(({ en }) => en === null);
  const conDueno = (nodo: IdNodo): boolean =>
    variables.some(({ clase, lleva }) => clase === 'dueno' && lleva === nodo);
  // A un miembro solo se llega por una variable que tenga el nodo en el que está.
  const sueltas = punteros
    .filter((uno) => lleno(uno) && (uno.en === null || conDueno(uno.en)))
    .map(({ id }): Accion => ({ tipo: 'soltar', cual: id }));
  if (montaje === 'ciclo') return sueltas;
  const dueno = variables.find((uno) => uno.clase === 'dueno' && lleno(uno));
  const mira = variables.find((uno) => uno.clase === 'observador' && lleno(uno));
  const vacios = variables.filter((uno) => !lleno(uno));
  const libre = vacios.find(({ clase }) => clase === 'dueno');
  return [
    ...sueltas,
    ...(dueno === undefined
      ? []
      : vacios.map(({ id }): Accion => ({ tipo: 'copiar', desde: dueno.id, a: id }))),
    ...(mira === undefined || libre === undefined || respuesta === 'nadie'
      ? []
      : [{ tipo: 'preguntar', con: mira.id, a: libre.id } as const]),
  ];
}

/** Si nadie elige, las variables se van como al acabar el bloque: la última que se declaró, la primera. */
function siguiente(estado: Estado): Accion | null {
  const solo = pendiente(estado);
  if (solo !== null) return solo;
  const llenas = estado.punteros.filter(({ en, lleva }) => en === null && lleva !== null);
  const duenos = llenas.filter(({ clase }) => clase === 'dueno');
  const cual = duenos.at(-1) ?? llenas.at(-1);
  return cual === undefined ? null : { tipo: 'soltar', cual: cual.id };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-contadores-de-shared-ptr',
  iniciar,
  reducir,
  siguiente,
  alternativas: (estado) => {
    const solo = pendiente(estado);
    return solo === null ? opciones(estado) : [solo];
  },
  describir: describirAccion,
  narrar,
  piezas: primerNivel,
  examinar,
  invariantes: [
    {
      nombre: 'nadie es dueño de algo que ha muerto',
      seCumple: (estado) =>
        estado.punteros.every(
          ({ clase, lleva }) => clase !== 'dueno' || lleva === null || nodoDe(estado, lleva)?.vive === true,
        ),
    },
    {
      nombre: 'el bloque sigue mientras alguien pueda preguntarle',
      seCumple: (estado) =>
        estado.punteros.every(({ lleva }) => lleva === null || nodoDe(estado, lleva)?.bloque === true),
    },
    {
      nombre: 'no queda memoria a la que ya no lleve nadie',
      seCumple: (estado) => perdida(estado) === 0,
      // Es lo que pasa cuando cada uno es dueño del otro, y la escena está para verlo.
      exigible: ({ montaje, vuelta }) => montaje !== 'ciclo' || vuelta !== 'dueno',
    },
  ],
};
