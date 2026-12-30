/**
 * Un texto corto y sus tres cuentas: letras, líneas y palabras. Con tres vueltas se lee entero una vez por cada cuenta, y de
 * una vez las tres miran la misma letra. El lector lo sigue letra a letra, cambia de manera y escribe otro texto.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';
import {
  dentro,
  esBlanco,
  letrasDelTexto,
  lleva,
  MANERAS,
  MAXIMO,
  MEDIDAS,
  miradasDe,
  PARTES,
  suma,
  vistasPor,
} from './contar.ts';
import type { Manera, Mirada, Parte } from './contar.ts';

export interface Configuracion {
  readonly texto: string;
  readonly manera: Manera;
}
export interface Estado extends Configuracion {
  /** Las letras que se han mirado, contando otra vez las de cada vuelta. */
  readonly dadas: number;
}

export type Accion = { readonly tipo: 'sigue' } | { readonly tipo: 'manera'; readonly manera: Manera };

export type Suceso =
  | { readonly tipo: 'mira'; readonly mirada: Mirada; readonly queda: Estado }
  | { readonly tipo: 'manera'; readonly manera: Manera }
  | { readonly tipo: 'acabado' };

/* — Lo que se sabe de un estado —————————————————————————————————————————————————— */

const miradas = ({ manera, texto }: Configuracion): readonly Mirada[] =>
  miradasDe(manera, letrasDelTexto(texto).length);
export const haAcabado = (estado: Estado): boolean => estado.dadas === miradas(estado).length;
/** La letra que se acaba de mirar, y la que toca. */
export const laUltima = (estado: Estado): Mirada | null => miradas(estado)[estado.dadas - 1] ?? null;
export const laQueToca = (estado: Estado): Mirada | null => miradas(estado)[estado.dadas] ?? null;
/** Cuántas letras ha visto una cuenta, y lo que lleva con ellas. */
export const vistas = (parte: Parte, { manera, texto, dadas }: Estado): number =>
  vistasPor(parte, manera, letrasDelTexto(texto).length, dadas);
export const cuenta = (parte: Parte, estado: Estado): number =>
  lleva(parte, letrasDelTexto(estado.texto), vistas(parte, estado));

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

export const NOMBRE_DE_MANERA: Readonly<Record<Manera, string>> = {
  'a-mano': 'a mano',
  'tres-vueltas': 'tres vueltas',
  'de-una-vez': 'de una vez',
};
export const NOMBRE_DE_PARTE: Readonly<Record<Parte, string>> = {
  letras: 'letras',
  lineas: 'líneas',
  palabras: 'palabras',
};
const UNA: Readonly<Record<Parte, string>> = { letras: 'letra', lineas: 'línea', palabras: 'palabra' };
const enLetras = (cuantas: number, parte: Parte): string =>
  `${cuantas} ${cuantas === 1 ? UNA[parte] : NOMBRE_DE_PARTE[parte]}`;
const lista = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
const lasDe = (partes: readonly Parte[]): string =>
  lista(partes.map((parte) => `las ${NOMBRE_DE_PARTE[parte]}`));

const nombreDeLetra = (letra: string): string =>
  letra === ' '
    ? 'el espacio'
    : letra === '\n'
      ? 'el salto de línea'
      : letra === '\t'
        ? 'el tabulador'
        : `la ${citarCodigo(letra)}`;
/** «12 450». */
export const enMiles = (n: number): string => String(n).replace(/\B(?=(?:\d{3})+$)/gu, '\u202F');
const conComa = (n: number): string => String(n).replace('.', ',');

const todas = (estado: Estado): string =>
  lista(PARTES.map((parte) => enLetras(cuenta(parte, estado), parte)));

function narrarMirada({ sitio, partes }: Mirada, queda: Estado): string {
  const letras = letrasDelTexto(queda.texto);
  const letra = nombreDeLetra(letras[sitio] ?? '');
  const suben = partes.filter((parte) => suma(parte, letras, sitio) === 1);
  const otras = partes.filter((parte) => suma(parte, letras, sitio) === 0);
  const final = haAcabado(queda) ? ` En total, ${todas(queda)}.` : '';
  const [sola] = partes;
  if (queda.manera === 'tres-vueltas' && sola !== undefined)
    return `Vuelta de ${lasDe([sola])}. Con ${letra} se suma ${suben.length}.${final}`;
  if (queda.manera === 'a-mano')
    return `Con ${letra} ${suben.length === 1 ? 'solo suben' : 'suben'} ${lasDe(suben)}. ${
      otras.length === 0
        ? ''
        : `${otras.length === 1 ? 'La cuenta' : 'Las cuentas'} de ${lasDe(otras)} ${otras.length === 1 ? 'no se toca' : 'no se tocan'}.`
    }${final}`;
  return `Con ${letra}, ${lasDe(suben)} suman uno${otras.length === 0 ? '' : `, y ${lasDe(otras)}, cero`}.${final}`;
}

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'manera')
    return {
      estado: { ...estado, manera: accion.manera, dadas: 0 },
      sucesos: [{ tipo: 'manera', manera: accion.manera }],
    };
  const mirada = laQueToca(estado);
  if (mirada === null) return { estado, sucesos: [{ tipo: 'acabado' }] };
  const queda: Estado = { ...estado, dadas: estado.dadas + 1 };
  return { estado: queda, sucesos: [{ tipo: 'mira', mirada, queda }] };
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

const QUE_MIRA: Readonly<Record<Parte, string>> = {
  letras: 'Suma uno con cada letra, sea la que sea. Los espacios y los saltos de línea también cuentan.',
  lineas: 'Suma uno con cada salto de línea.',
  palabras:
    'Suma uno al entrar en una palabra. Recuerda si con la letra de antes estaba dentro de una, y por eso dos espacios seguidos no cuentan dos veces.',
};

function examinarParte(estado: Estado, parte: Parte): PiezaViva {
  const van = vistas(parte, estado);
  const ahora = dentro(letrasDelTexto(estado.texto), van - 1) ? 'dentro de una' : 'fuera';
  return {
    id: `parte/${parte}`,
    padre: 'partes',
    nombre: `La cuenta de ${NOMBRE_DE_PARTE[parte]}`,
    valor: enLetras(cuenta(parte, estado), parte),
    explicacion: `${QUE_MIRA[parte]}${parte === 'palabras' && van > 0 ? ` Ahora está ${ahora}.` : ''}`,
    partes: [],
    relaciones: [],
  };
}

const COMO_ES: Readonly<Record<Manera, string>> = {
  'a-mano':
    'El de Kernighan y Ritchie, un bucle con las tres cuentas mezcladas. Salta lo que no le toca a cada letra.',
  'tres-vueltas':
    'Un bucle por cuenta. El compilador ve que contar letras es saber lo que mide el texto, y esa vuelta no la da.',
  'de-una-vez': 'Un bucle, y con cada letra se llama a las tres. Todas suman algo, aunque sea cero.',
};

function examinar(estado: Estado, id: string): PiezaViva | null {
  const letras = letrasDelTexto(estado.texto);
  const ultima = laUltima(estado);
  const suelta = { id, padre: null, relaciones: [] };
  switch (id) {
    case 'maneras':
      return {
        ...suelta,
        nombre: 'Cómo está escrito',
        valor: NOMBRE_DE_MANERA[estado.manera],
        explicacion:
          'Las tres cuentan lo mismo. Cambia cuántas veces se lee el texto y lo que se hace con cada letra.',
        partes: MANERAS.map((manera) => `manera/${manera}`),
      };
    case 'texto':
      return {
        ...suelta,
        nombre: 'El texto',
        valor:
          ultima === null
            ? `${enLetras(letras.length, 'letras')}, sin leer`
            : `va por ${nombreDeLetra(letras[ultima.sitio] ?? '')}, la ${ultima.sitio + 1} de ${letras.length}`,
        explicacion: 'La casilla vacía es un espacio, y la flecha, un salto de línea.',
        partes: [],
      };
    case 'partes':
      return {
        ...suelta,
        nombre: 'Las tres cuentas',
        valor: todas(estado),
        explicacion: 'Una fila por cuenta y una columna por letra. En cada casilla, lo que ha sumado.',
        partes: PARTES.map((parte) => `parte/${parte}`),
      };
    case 'miradas':
      return {
        ...suelta,
        nombre: 'Las letras que se leen',
        valor: enLetras(estado.dadas, 'letras'),
        explicacion: `Contando las repetidas. Con este texto, al acabar son ${miradas(estado).length}.`,
        partes: [],
      };
    default:
      break;
  }
  const parte = PARTES.find((una) => `parte/${una}` === id);
  if (parte !== undefined) return examinarParte(estado, parte);
  const manera = MANERAS.find((una) => `manera/${una}` === id);
  if (manera === undefined) return null;
  const { instrucciones, lineas } = MEDIDAS[manera];
  return {
    id,
    padre: 'maneras',
    nombre: { 'a-mano': 'A mano', 'tres-vueltas': 'Tres vueltas', 'de-una-vez': 'De una vez' }[manera],
    valor: `${enMiles(instrucciones)} instrucciones`,
    explicacion: `${COMO_ES[manera]} En el capítulo se midió por cada mil letras, y trajo ${conComa(lineas)} líneas a la caché.`,
    partes: [],
    relaciones: [],
  };
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-contar-palabras-por-partes',
  iniciar: ({ texto, manera }) => ({ texto, manera, dadas: 0 }),
  reducir,
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'manera')
      return `Cuéntalo ${{ 'a-mano': 'a mano', 'tres-vueltas': 'dando tres vueltas', 'de-una-vez': 'de una vez' }[accion.manera]}`;
    const mirada = laQueToca(estado);
    return mirada === null
      ? 'Ya está contado'
      : `Mira ${nombreDeLetra(letrasDelTexto(estado.texto)[mirada.sitio] ?? '')}`;
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'mira':
        return { texto: narrarMirada(suceso.mirada, suceso.queda), categoria: 'ilustracion' };
      case 'manera':
        return { texto: `El mismo texto, ${NOMBRE_DE_MANERA[suceso.manera]}. Se empieza a contar otra vez.` };
      case 'acabado':
        return { texto: 'El texto ya está contado.' };
    }
  },
  piezas: () => ['maneras', 'texto', 'partes', 'miradas'],
  examinar,
  invariantes: [
    {
      nombre: 'hay tantas líneas como saltos vistos, y palabras como grupos de letras seguidas',
      seCumple: (estado) => {
        const vistasDe = (parte: Parte) =>
          letrasDelTexto(estado.texto).slice(0, vistas(parte, estado)).join('');
        return (
          cuenta('lineas', estado) === vistasDe('lineas').split('\n').length - 1 &&
          cuenta('palabras', estado) ===
            vistasDe('palabras')
              .split(/[ \n\t]+/u)
              .filter((una) => una !== '').length
        );
      },
    },
    {
      nombre: 'no se miran más letras de las que hay en las vueltas que tocan',
      seCumple: (estado) => estado.dadas >= 0 && estado.dadas <= miradas(estado).length,
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

/** Tres palabras, con dos espacios seguidos y un salto al final. */
const TEXTO = 'voy  al mar\n';
const TODO = letrasDelTexto(TEXTO).length;

/** Los sitios en los que ha sumado la cuenta de las palabras. */
const dondeSuman = ({ texto }: Estado): readonly number[] => {
  const letras = letrasDelTexto(texto);
  return letras.flatMap((_, sitio) => (suma('palabras', letras, sitio) === 1 ? [sitio] : []));
};

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'de-una-vez',
    titulo: 'Tres cuentas y una sola vuelta',
    invitacion:
      'Con cada letra se llena una columna. Cambia a tres vueltas y verás las mismas casillas, llenas por filas. También puedes escribir tu texto.',
    configuracion: { texto: TEXTO, manera: 'de-una-vez' },
    horizonte: TODO,
    fotogramas: [1, 5, TODO],
    prediccion: {
      pregunta: '¿Con qué letra suma uno la cuenta de las palabras?',
      opciones: ['Con la primera de cada palabra', 'Con la última de cada palabra', 'Con cada espacio'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const letras = letrasDelTexto(estado.texto);
        const sitios = dondeSuman(estado);
        if (sitios.every((sitio) => esBlanco(letras[sitio] ?? ''))) return 2;
        return sitios.every((sitio) => !dentro(letras, sitio - 1)) ? 0 : 1;
      },
      explicacion: ([{ estado }]) => {
        const letras = letrasDelTexto(estado.texto);
        return `Aquí, con ${lista(dondeSuman(estado).map((sitio) => nombreDeLetra(letras[sitio] ?? '')))}. Recuerda si ya estaba dentro de una palabra, y por eso los dos espacios seguidos no la engañan.`;
      },
    },
  },
  {
    id: 'tres-vueltas',
    titulo: 'Una vuelta por cuenta',
    invitacion: 'Ahora se llenan las filas, de una en una. Cuenta cuántas veces se lee la misma letra.',
    configuracion: { texto: TEXTO, manera: 'tres-vueltas' },
    horizonte: PARTES.length * TODO,
    fotogramas: [4, 17, PARTES.length * TODO],
    prediccion: {
      pregunta: `¿Cuántas letras se leen en total, si el texto tiene ${TODO}?`,
      opciones: [String(TODO), String(2 * TODO), String(3 * TODO)],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => estado.dadas / letrasDelTexto(estado.texto).length - 1,
      explicacion: ([{ estado }]) =>
        `${estado.dadas}, el texto entero por cada cuenta. En la tabla del capítulo se trae el doble de líneas que de una vez, y no el triple, porque el compilador se ahorra la vuelta de las letras.`,
    },
  },
  {
    id: 'a-mano',
    titulo: 'El de Kernighan y Ritchie',
    invitacion:
      'Los huecos son lo que se salta. Compáralo con el de una vez, que en esas casillas suma cero.',
    configuracion: { texto: 'sol\n  y mar', manera: 'a-mano' },
    horizonte: letrasDelTexto('sol\n  y mar').length,
    fotogramas: [4, letrasDelTexto('sol\n  y mar').length],
  },
];

export const mesaDeContar: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-contar-palabras-por-partes',
    titulo: 'Letras, líneas y palabras',
    resumen: 'Un texto corto contado de tres maneras, letra a letra.',
    representa: [
      'Las tres maneras del capítulo de contar letras, líneas y palabras, con lo que suma cada cuenta en cada letra.',
      'Lo único que hay que recordar para contar palabras, si se estaba dentro de una.',
      'Las instrucciones por cada mil letras, que son las que midió el programa del capítulo con un millón.',
    ],
    omite: [
      'Lo que hace el compilador. La vuelta de las letras no la da, y la de las líneas la hace de dieciséis en dieciséis.',
      `Los textos largos. Aquí caben ${MAXIMO} letras, y la diferencia se nota con millones.`,
      'Que una letra con tilde ocupa dos bytes en UTF-8. El programa contaría dos, y aquí es una.',
    ],
    fuentes: [
      {
        recurso: '09-2009-gibbons-oliveira-essence-of-the-iterator-pattern',
        lugar: '§6.1, pp. 17 a 19',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeContar);
