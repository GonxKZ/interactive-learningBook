/**
 * Un formulario y sus cuatro comprobaciones, hechas a la vez de las dos maneras del capítulo. Atadas, cada una espera el valor
 * de la anterior. Juntas, ninguna necesita a otra. El lector cambia lo que pone en cada campo y mira por dónde va cada una.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  CAMPOS,
  CIFRAS_DE_TELEFONO,
  comoEsta,
  elSiguiente,
  envios,
  MANERAS,
  quejaDe,
  quejasDe,
  TOPES,
} from './validar.ts';
import type { Campo, Como, Formulario, Manera } from './validar.ts';

export interface Configuracion {
  readonly formulario: Formulario;
}
export interface Estado extends Configuracion {
  /** Los campos que ya se han mirado. */
  readonly vistos: number;
  /** Ya se sabe lo que da cada manera. */
  readonly acabado: boolean;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  /** Cambia lo que pone en un campo por lo siguiente de su lista, y se vuelve a enviar. */
  | { readonly tipo: 'escribe'; readonly campo: Campo };

export type Suceso =
  | { readonly tipo: 'mira'; readonly campo: Campo; readonly formulario: Formulario }
  | { readonly tipo: 'da'; readonly formulario: Formulario }
  | { readonly tipo: 'escribe'; readonly campo: Campo; readonly pone: string }
  | { readonly tipo: 'acabado' };

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

export const NOMBRE: Readonly<Record<Campo, string>> = {
  nombre: 'nombre',
  edad: 'edad',
  distancia: 'distancia',
  telefono: 'teléfono',
};
const CON_ARTICULO: Readonly<Record<Campo, string>> = {
  nombre: 'el nombre',
  edad: 'la edad',
  distancia: 'la distancia',
  telefono: 'el teléfono',
};
const enMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
const conComillas = (texto: string): string => `«${texto}»`;
const enQuejas = (cuantas: number): string => (cuantas === 1 ? 'una queja' : `${cuantas} quejas`);

/** Lo que lleva dado una manera, y al final, lo que da. */
export function loQueLleva(manera: Manera, { formulario, vistos, acabado }: Estado): string {
  const cuantas = quejasDe(manera, formulario, vistos).length;
  if (cuantas > 0) return enQuejas(cuantas);
  return acabado ? 'la inscripción' : vistos === 0 ? 'por empezar' : 'sin quejas';
}

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { formulario, vistos, acabado } = estado;
  if (accion.tipo === 'escribe') {
    const { campo } = accion;
    const pone = elSiguiente(campo, formulario[campo]);
    return {
      estado: { formulario: { ...formulario, [campo]: pone }, vistos: 0, acabado: false },
      sucesos: [{ tipo: 'escribe', campo, pone }],
    };
  }
  const campo = CAMPOS[vistos];
  if (campo !== undefined)
    return { estado: { ...estado, vistos: vistos + 1 }, sucesos: [{ tipo: 'mira', campo, formulario }] };
  return acabado
    ? { estado, sucesos: [{ tipo: 'acabado' }] }
    : { estado: { ...estado, acabado: true }, sucesos: [{ tipo: 'da', formulario }] };
}

/* — Lo que se cuenta ————————————————————————————————————————————————————————— */

function narrarMirada(campo: Campo, formulario: Formulario): string {
  const lugar = CAMPOS.indexOf(campo);
  const queja = quejaDe(campo, formulario[campo]);
  const siguiente = CAMPOS[lugar + 1];
  const enCadena = comoEsta('atadas', formulario, campo, CAMPOS.length);
  if (enCadena === 'no-se-llama')
    return queja === null
      ? `Juntas, ${CON_ARTICULO[campo]} vale. Atadas, a esta no la llama nadie.`
      : `Juntas, otra queja, ${conComillas(queja)}. Atadas, a esta no la llama nadie.`;
  if (queja !== null)
    return `${enMayuscula(queja)}. Atadas, se acaba aquí${siguiente === undefined ? '' : `, porque la siguiente es una función que recibe ${CON_ARTICULO[campo]}`}. Juntas, la queja se guarda${siguiente === undefined ? '' : ' y se mira la siguiente'}.`;
  return siguiente === undefined
    ? `${enMayuscula(CON_ARTICULO[campo])} vale, y era lo último.`
    : `${enMayuscula(CON_ARTICULO[campo])} vale. Atadas, se le entrega a la función que mira ${CON_ARTICULO[siguiente]}. Juntas, espera a las demás.`;
}

function narrarFinal(formulario: Formulario): string {
  const [atadas, juntas] = [quejasDe('atadas', formulario), quejasDe('juntas', formulario)];
  if (juntas.length === 0) return 'Las dos dan lo mismo, la inscripción.';
  return atadas.length === juntas.length
    ? 'Las dos dan una queja, la misma.'
    : `Atadas dan ${enQuejas(atadas.length)}. Juntas, ${juntas.length}.`;
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

const COMO: Readonly<Record<Como, string>> = {
  'por-mirar': 'por mirar',
  vale: 'vale',
  mal: 'mal',
  'no-se-llama': 'no se llama',
};
const PIDE: Readonly<Record<Campo, string>> = {
  nombre: 'Tiene que poner algo.',
  edad: `Tiene que ser un número entre ${TOPES.edad[0]} y ${TOPES.edad[1]}.`,
  distancia: `En kilómetros. Tiene que ser un número entre ${TOPES.distancia[0]} y ${TOPES.distancia[1]}.`,
  telefono: `Tiene que tener ${CIFRAS_DE_TELEFONO} cifras.`,
};

function examinarComprobacion(estado: Estado, manera: Manera, campo: Campo): PiezaViva {
  const lugar = CAMPOS.indexOf(campo);
  const anterior = CAMPOS[lugar - 1];
  const queja = quejaDe(campo, estado.formulario[campo]);
  const como = comoEsta(manera, estado.formulario, campo, estado.vistos);
  return {
    id: `${manera}/${campo}`,
    padre: manera,
    nombre: `${enMayuscula(CON_ARTICULO[campo])}, ${manera === 'atadas' ? 'en la cadena' : 'por su cuenta'}`,
    valor: como === 'mal' && queja !== null ? `mal, ${queja}` : COMO[como],
    explicacion:
      manera === 'juntas'
        ? 'No necesita nada de las otras tres, así que se hace siempre.'
        : anterior === undefined
          ? 'Es la primera. Si falla, no se hace ninguna más.'
          : `Está dentro de una función que recibe ${CON_ARTICULO[anterior]}. Sin ${NOMBRE[anterior]} no se llega a ella.`,
    partes: [],
    relaciones:
      manera === 'atadas' && anterior !== undefined
        ? [
            {
              tipo: 'necesita',
              hacia: `atadas/${anterior}`,
              explicacion: `Solo se hace si antes ha salido bien ${CON_ARTICULO[anterior]}.`,
            },
          ]
        : [],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { formulario } = estado;
  if (id === 'formulario') {
    const mal = quejasDe('juntas', formulario).length;
    return {
      id,
      padre: null,
      nombre: 'El formulario',
      valor: mal === 0 ? 'los cuatro campos bien' : `${mal} de ${CAMPOS.length} campos mal`,
      explicacion: 'Lo que ha escrito quien quiere correr. Al tocar un campo cambia lo que pone.',
      partes: CAMPOS.map((campo) => `campo/${campo}`),
      relaciones: [],
    };
  }
  const manera = MANERAS.find((una) => una === id);
  if (manera !== undefined) {
    const cuantas = envios(manera, formulario);
    return {
      id,
      padre: null,
      nombre: manera === 'atadas' ? 'Atadas, con `and_then`' : 'Juntas, con `junta`',
      valor: loQueLleva(manera, estado),
      explicacion: `${
        manera === 'atadas'
          ? 'Cada comprobación recibe lo que ha dado la anterior. Donde falla una, se para.'
          : 'Las cuatro se hacen por separado, y después se junta lo que han dado.'
      } Si solo se arregla lo que dice, este formulario hay que enviarlo ${cuantas === 1 ? 'una vez' : `${cuantas} veces`}.`,
      partes: CAMPOS.map((campo) => `${manera}/${campo}`),
      relaciones: [],
    };
  }
  for (const campo of CAMPOS) {
    if (id === `campo/${campo}`)
      return {
        id,
        padre: 'formulario',
        nombre: enMayuscula(NOMBRE[campo]),
        valor: formulario[campo] === '' ? 'vacío' : `\`${formulario[campo]}\``,
        explicacion: PIDE[campo],
        partes: [],
        relaciones: [],
      };
    for (const una of MANERAS) if (id === `${una}/${campo}`) return examinarComprobacion(estado, una, campo);
  }
  return null;
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-validar-de-dos-maneras',
  iniciar: ({ formulario }) => ({ formulario, vistos: 0, acabado: false }),
  reducir,
  siguiente: ({ acabado }) => (acabado ? null : { tipo: 'sigue' }),
  describir: (accion, { formulario, vistos }) => {
    if (accion.tipo === 'escribe') {
      const { campo } = accion;
      const pone = elSiguiente(campo, formulario[campo]);
      return pone === '' ? `Deja vacío ${CON_ARTICULO[campo]}` : `Pon \`${pone}\` en ${CON_ARTICULO[campo]}`;
    }
    const campo = CAMPOS[vistos];
    return campo === undefined ? 'Mira qué da cada una' : `Mira ${CON_ARTICULO[campo]}`;
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'mira':
        return { texto: narrarMirada(suceso.campo, suceso.formulario), categoria: 'ilustracion' };
      case 'da':
        return { texto: narrarFinal(suceso.formulario), categoria: 'ilustracion' };
      case 'escribe':
        return {
          texto:
            suceso.pone === ''
              ? `Ahora ${CON_ARTICULO[suceso.campo]} está vacío. Se vuelve a enviar.`
              : `En ${CON_ARTICULO[suceso.campo]} pone ahora \`${suceso.pone}\`. Se vuelve a enviar.`,
        };
      case 'acabado':
        return { texto: 'Ya se sabe lo que da cada una.' };
    }
  },
  piezas: () => ['formulario', ...MANERAS],
  examinar,
  invariantes: [
    {
      nombre: 'atadas dan una queja como mucho',
      seCumple: ({ formulario, vistos }) => quejasDe('atadas', formulario, vistos).length <= 1,
    },
    {
      nombre: 'juntas dan una queja por cada campo que está mal',
      seCumple: ({ formulario, acabado }) =>
        !acabado ||
        quejasDe('juntas', formulario).length ===
          CAMPOS.filter((campo) => quejaDe(campo, formulario[campo]) !== null).length,
    },
    {
      nombre: 'no se sabe lo que da ninguna hasta que se han mirado los cuatro campos',
      seCumple: ({ vistos, acabado }) =>
        vistos >= 0 && vistos <= CAMPOS.length && (!acabado || vistos === CAMPOS.length),
    },
    {
      nombre: 'las dos aceptan los mismos formularios',
      seCumple: ({ formulario }) =>
        (quejasDe('atadas', formulario).length === 0) === (quejasDe('juntas', formulario).length === 0),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

/** El de la prueba del capítulo, con los cuatro campos mal. */
export const TODO_MAL: Formulario = { nombre: '', edad: 'doce', distancia: '420', telefono: '60012' };
const TODO_BIEN: Formulario = { nombre: 'Ana', edad: '34', distancia: '10', telefono: '600123456' };

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'cuatro-mal',
    titulo: 'Los cuatro campos mal',
    invitacion:
      'Es el formulario del capítulo. Míralo de las dos maneras y después toca un campo para arreglarlo, como haría quien solo sabe lo que le han dicho.',
    configuracion: { formulario: TODO_MAL },
    horizonte: 5,
    fotogramas: [1, 3, 5],
    prediccion: {
      pregunta: '¿Cuántas quejas recibe el corredor si las comprobaciones van atadas?',
      opciones: ['Ninguna', 'Una', 'Cuatro'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => [0, 1, 4].indexOf(quejasDe('atadas', estado.formulario).length),
      explicacion: ([{ estado }]) => {
        const { formulario } = estado;
        const [primera] = quejasDe('atadas', formulario);
        return `Una, ${conComillas(primera === undefined ? '' : (quejaDe(primera, formulario[primera]) ?? ''))}. Las otras tres comprobaciones no llegan a hacerse. Juntas dan ${quejasDe('juntas', formulario).length}.`;
      },
    },
  },
  {
    id: 'dos-mal',
    titulo: 'La edad y el teléfono mal',
    invitacion: 'Arregla solo lo que digan las atadas, envíalo otra vez y cuenta cuántas veces hace falta.',
    configuracion: { formulario: { ...TODO_BIEN, edad: '12', telefono: '60012' } },
    horizonte: 5,
    fotogramas: [2, 5],
    prediccion: {
      pregunta: '¿Cuántas veces hay que enviarlo si van atadas y cada vez se arregla solo lo que dicen?',
      opciones: ['Una', 'Dos', 'Tres'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => envios('atadas', estado.formulario) - 1,
      explicacion: ([{ estado }]) => {
        const { formulario } = estado;
        const [primero, segundo] = quejasDe('juntas', formulario).map((campo) => CON_ARTICULO[campo]);
        return `Hacen falta ${envios('atadas', formulario)}. La primera vez se quejan de ${primero ?? ''}, la segunda, de ${segundo ?? ''}, y la tercera ya entra. Juntas, bastan ${envios('juntas', formulario)}.`;
      },
    },
  },
  {
    id: 'todo-bien',
    titulo: 'Todo bien a la primera',
    invitacion: 'Sin nada mal, las dos dan lo mismo. Estropea un campo y mira a cuál se le nota más.',
    configuracion: { formulario: TODO_BIEN },
    horizonte: 5,
    fotogramas: [2, 5],
  },
];

export const mesaDeValidar: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-validar-de-dos-maneras',
    titulo: 'Un formulario, atado y junto',
    resumen: 'Cuatro comprobaciones encadenadas o por separado, y cuántas quejas da cada manera.',
    representa: [
      'Las cuatro comprobaciones del programa del capítulo, con sus mismas quejas.',
      'Las dos maneras de unirlas: con `and_then`, cada una dentro de la anterior, y con `junta`, que las recibe ya hechas.',
    ],
    omite: [
      'En qué orden se hacen las que van juntas. C++ no lo dice, y como ninguna necesita a otra, sale lo mismo. Aquí van de izquierda a derecha.',
      'Lo que se guarda por el camino. Atadas, cada función recuerda los valores de las anteriores hasta que se hace la inscripción.',
    ],
    fuentes: [
      { recurso: '09-2008-mcbride-paterson-applicative-programming-with-effects', lugar: '§5, pp. 7 a 9' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeValidar);
