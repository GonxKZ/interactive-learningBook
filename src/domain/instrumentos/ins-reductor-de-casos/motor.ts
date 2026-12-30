/** El reductor `ddmin` con programas de L: quita líneas mientras el programa siga fallando. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { ClaseDeFallo } from '#dominio/lenguaje-l/index.ts';
import { probar, sirve } from './caso.ts';
import type { Criterio, Veredicto } from './caso.ts';

export type Estrategia = 'a-trozos' | 'de-una-en-una';

export interface Configuracion {
  /** Las líneas de un programa de L que falla. */
  readonly programa: readonly string[];
  readonly criterio: Criterio;
  readonly estrategia: Estrategia;
}

export interface Prueba {
  /** Los números de las líneas que se quitaron, contando desde uno. */
  readonly sin: readonly number[];
  readonly veredicto: Veredicto;
  readonly sirve: boolean;
}

export interface Estado extends Configuracion {
  /** Los números de las líneas que quedan, contando desde uno. */
  readonly quedan: readonly number[];
  /** Por qué fallaba el programa entero. */
  readonly objetivo: ClaseDeFallo;
  /** Por qué falla lo que queda. */
  readonly fallo: ClaseDeFallo;
  /** El número de la línea en la que falla. */
  readonly fallaEn: number;
  /** En cuántos trozos se parte lo que queda, y cuál toca. */
  readonly trozos: number;
  readonly turno: number;
  /** Todas las que se han hecho, en orden. */
  readonly pruebas: readonly Prueba[];
  readonly acabado: boolean;
}

export type Accion =
  { readonly tipo: 'prueba' } | { readonly tipo: 'quita'; readonly lineas: readonly number[] };

export type Suceso = (
  | {
      readonly tipo: 'quitadas';
      readonly sin: readonly number[];
      readonly fallo: ClaseDeFallo;
      readonly antes: ClaseDeFallo;
      readonly quedan: number;
    }
  | { readonly tipo: 'repuestas'; readonly sin: readonly number[]; readonly veredicto: Veredicto }
  | { readonly tipo: 'mas-pequenos'; readonly largo: number }
  | { readonly tipo: 'acaba'; readonly quedan: number; readonly pruebas: number }
  | { readonly tipo: 'nada-que-quitar' }
) & { readonly piezas: readonly IdPieza[] };

export const FALLA: Readonly<Record<ClaseDeFallo, string>> = {
  desbordamiento: 'un desbordamiento',
  'division-por-cero': 'una división por cero',
  'conversion-invalida': 'una conversión que no se puede hacer',
  'presupuesto-agotado': 'el presupuesto agotado',
  'pila-agotada': 'demasiadas llamadas abiertas',
  'id-cambiado': 'un `id` cambiado',
};

const largoDe = ({ quedan, trozos }: Pick<Estado, 'quedan' | 'trozos'>): number =>
  Math.max(1, Math.ceil(quedan.length / trozos));

/** Las líneas que toca quitar en la prueba siguiente. */
export function tocan(estado: Estado): readonly number[] {
  const largo = largoDe(estado);
  return estado.quedan.slice(estado.turno * largo, (estado.turno + 1) * largo);
}

/** Las líneas del programa que se ejecutó en cada prueba, y las que se quedaron después. */
export interface Paso {
  readonly probadas: readonly number[];
  readonly quedan: readonly number[];
}

export function pasosDe({ programa, pruebas }: Pick<Estado, 'programa' | 'pruebas'>): readonly Paso[] {
  let quedan: readonly number[] = programa.map((_, lugar) => lugar + 1);
  return pruebas.map(({ sin, sirve: vale }) => {
    const probadas = quedan.filter((numero) => !sin.includes(numero));
    if (vale) quedan = probadas;
    return { probadas, quedan };
  });
}

const textoDe = (programa: readonly string[], numeros: readonly number[]): readonly string[] =>
  programa.filter((_, lugar) => numeros.includes(lugar + 1));

const deCuantas = (cuantas: number): string => (cuantas === 1 ? 'una línea' : `${cuantas} líneas`);

/** «La línea 3», «Las líneas 3 a 6» o «Las líneas 2, 5 y 7». */
function nombrar(numeros: readonly number[], articulo: 'la' | 'La'): string {
  const [primera = 0] = numeros;
  const ultima = numeros.at(-1) ?? primera;
  if (numeros.length < 2) return `${articulo} línea ${primera}`;
  const seguidas = ultima - primera === numeros.length - 1 && numeros.length > 2;
  const cuales = seguidas ? `${primera} a ${ultima}` : `${numeros.slice(0, -1).join(', ')} y ${ultima}`;
  return `${articulo}s líneas ${cuales}`;
}

function contar(veredicto: Veredicto): string {
  switch (veredicto.clase) {
    case 'no-es-un-programa':
      return 'no es un programa de L';
    case 'acaba-bien':
      return 'acaba bien';
    case 'falla':
      return `falla por ${FALLA[veredicto.fallo]}`;
  }
}

const RAICES = ['programa', 'criterio', 'prueba', 'cuenta'] as const;

function piezaDePrograma(
  { programa, quedan, fallo, fallaEn, pruebas }: Estado,
  id: IdPieza,
): PiezaViva | null {
  if (id === 'programa')
    return {
      id,
      padre: null,
      nombre: 'El programa',
      valor: `${quedan.length} de ${programa.length} líneas`,
      explicacion: `Lo que queda falla por ${FALLA[fallo]}, en la línea ${fallaEn}.`,
      partes: quedan.map((numero): IdPieza => `programa/${numero}`),
      relaciones: [],
    };
  const numero = Number(id.split('/')[1]);
  const linea = programa[numero - 1];
  // La que se quita deja de ser una pieza: ya no está en el programa.
  if (linea === undefined || id !== `programa/${numero}` || !quedan.includes(numero)) return null;
  const sinElla = pruebas.findLast(({ sin }) => sin.includes(numero));
  return {
    id,
    padre: 'programa',
    nombre: `Línea ${numero}`,
    valor: `\`${linea.trim()}\``,
    explicacion: `${
      sinElla === undefined
        ? 'Todavía no se ha probado sin ella.'
        : `Sin ${nombrar(sinElla.sin, 'la')}, ${contar(sinElla.veredicto)}.`
    }${numero === fallaEn ? ' Es la que falla.' : ''}`,
    partes: [],
    relaciones: [],
  };
}

function piezaDePrueba({ pruebas, criterio }: Estado, id: IdPieza): PiezaViva | null {
  const ultima = pruebas.at(-1) ?? null;
  const base = { id, partes: [], relaciones: [] };
  switch (id) {
    case 'criterio':
      return {
        ...base,
        padre: null,
        nombre: 'Lo que tiene que pasar',
        valor: criterio === 'mismo-fallo' ? 'que falle por lo mismo' : 'que falle',
        explicacion:
          criterio === 'mismo-fallo'
            ? 'Un programa más corto solo vale si acaba con el mismo fallo que el entero.'
            : 'Un programa más corto vale si falla, sea por lo que sea.',
        relaciones: [
          {
            tipo: 'controla',
            hacia: 'prueba',
            explicacion: 'Decide si las líneas se quitan o se vuelven a poner.',
          },
        ],
      };
    case 'prueba':
      return {
        ...base,
        padre: null,
        nombre: 'La última prueba',
        valor: ultima === null ? 'ninguna' : ultima.sirve ? 'ha servido' : 'no ha servido',
        explicacion:
          ultima === null
            ? 'Cada prueba quita unas líneas, y ejecuta lo que queda.'
            : `Sin ${nombrar(ultima.sin, 'la')}, ${contar(ultima.veredicto)}.`,
        partes: ultima === null ? [] : ['prueba/sin', 'prueba/veredicto'],
      };
    case 'prueba/sin':
      return ultima === null
        ? null
        : {
            ...base,
            padre: 'prueba',
            nombre: 'Lo que se quitó',
            valor: nombrar(ultima.sin, 'la'),
            explicacion: ultima.sirve ? 'No han vuelto al programa.' : 'Han vuelto a su sitio.',
          };
    case 'prueba/veredicto':
      return ultima === null
        ? null
        : {
            ...base,
            padre: 'prueba',
            nombre: 'Lo que hizo el resto',
            valor: contar(ultima.veredicto),
            explicacion: 'Se analiza, se comprueban los tipos y, si es un programa de L, se ejecuta.',
          };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id.startsWith('programa')) return piezaDePrograma(estado, id);
  const base = { id, partes: [], relaciones: [] };
  if (id === 'cuenta')
    return {
      ...base,
      padre: null,
      nombre: 'Las pruebas',
      valor: String(estado.pruebas.length),
      explicacion:
        'Las veces que se ha ejecutado un programa más corto. Con uno de C, cada una es compilar dos veces.',
      partes: ['cuenta/largo'],
    };
  if (id === 'cuenta/largo')
    return {
      ...base,
      padre: 'cuenta',
      nombre: 'De cuántas en cuántas',
      valor: estado.acabado ? 'ninguna más' : deCuantas(largoDe(estado)),
      explicacion: estado.acabado
        ? 'Ya se ha probado a quitar cada línea por separado, y todas hacen falta.'
        : `Ahora ${tocan(estado).length === 1 ? 'toca' : 'tocan'} ${nombrar(tocan(estado), 'la')}.`,
    };
  return piezaDePrueba(estado, id);
}

const todas = (estado: Estado): readonly IdPieza[] => {
  const con = (id: IdPieza): readonly IdPieza[] => [id, ...(examinar(estado, id)?.partes ?? []).flatMap(con)];
  return RAICES.flatMap(con);
};

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

/** Desde dónde se vuelve a empezar cuando el programa ha menguado. */
function trasQuitar(estado: Estado, quedan: readonly number[], trozos: number): Estado {
  const nuevos = estado.estrategia === 'de-una-en-una' ? quedan.length : Math.max(trozos, 2);
  return { ...estado, quedan, trozos: Math.max(1, nuevos), turno: 0, acabado: quedan.length < 2 };
}

/** Si ya se han probado todos los trozos, se parten en otros más pequeños. Con los de una línea se acaba. */
function trasReponer(estado: Estado): Estado {
  const turno = estado.turno + 1;
  const largo = largoDe(estado);
  if (turno * largo < estado.quedan.length) return { ...estado, turno };
  if (largo === 1) return { ...estado, acabado: true };
  return { ...estado, turno: 0, trozos: Math.min(estado.trozos * 2, estado.quedan.length) };
}

function quitar(antes: Estado, sin: readonly number[], aMano: boolean): Transicion<Estado, Suceso> {
  const quedan = antes.quedan.filter((numero) => !sin.includes(numero));
  const veredicto = probar(textoDe(antes.programa, quedan));
  const vale = sirve(veredicto, antes.criterio, antes.objetivo);
  const probado = { ...antes, pruebas: [...antes.pruebas, { sin, veredicto, sirve: vale }] };
  if (sirve(veredicto, antes.criterio, antes.objetivo)) {
    const fallaEn = quedan[veredicto.linea - 1] ?? antes.fallaEn;
    const menguado = { ...probado, fallo: veredicto.fallo, fallaEn };
    const estado = trasQuitar(menguado, quedan, aMano ? 2 : antes.trozos - 1);
    const piezas = cambiadas(antes, estado);
    const sucesos: Suceso[] = [
      { tipo: 'quitadas', sin, fallo: veredicto.fallo, antes: antes.fallo, quedan: quedan.length, piezas },
    ];
    if (estado.acabado)
      sucesos.push({
        tipo: 'acaba',
        quedan: quedan.length,
        pruebas: estado.pruebas.length,
        piezas: ['programa'],
      });
    return { estado, sucesos };
  }
  const estado = aMano ? probado : trasReponer(probado);
  const piezas: readonly IdPieza[] = ['prueba', ...cambiadas(antes, estado)];
  const sucesos: Suceso[] = [{ tipo: 'repuestas', sin, veredicto, piezas }];
  if (estado.acabado && !antes.acabado)
    sucesos.push({
      tipo: 'acaba',
      quedan: quedan.length + sin.length,
      pruebas: estado.pruebas.length,
      piezas: ['cuenta/largo'],
    });
  else if (largoDe(estado) < largoDe(antes))
    sucesos.push({ tipo: 'mas-pequenos', largo: largoDe(estado), piezas: ['cuenta/largo'] });
  return { estado, sucesos };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'prueba')
    return estado.acabado
      ? { estado, sucesos: [{ tipo: 'nada-que-quitar', piezas: ['programa'] }] }
      : quitar(estado, tocan(estado), false);
  const suyas = estado.quedan.filter((numero) => accion.lineas.includes(numero));
  return suyas.length === 0
    ? { estado, sucesos: [{ tipo: 'nada-que-quitar', piezas: ['programa'] }] }
    : quitar(estado, suyas, true);
}

function describir(accion: Accion, estado: Estado): string {
  const lineas =
    accion.tipo === 'quita'
      ? estado.quedan.filter((numero) => accion.lineas.includes(numero))
      : estado.acabado
        ? []
        : tocan(estado);
  return lineas.length === 0 ? 'No hay nada que quitar' : `Prueba sin ${nombrar(lineas, 'la')}`;
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'quitadas':
      return `Sin ${nombrar(suceso.sin, 'la')}, el programa ${suceso.fallo === suceso.antes ? 'sigue fallando' : `falla por ${FALLA[suceso.fallo]}, y antes era por ${FALLA[suceso.antes]}`}. No ${suceso.sin.length === 1 ? 'vuelve' : 'vuelven'}, y ${suceso.quedan === 1 ? 'queda una línea' : `quedan ${suceso.quedan}`}.`;
    case 'repuestas': {
      const resto =
        suceso.veredicto.clase === 'no-es-un-programa'
          ? 'lo que queda no es un programa de L'
          : `el programa ${contar(suceso.veredicto)}`;
      return `Sin ${nombrar(suceso.sin, 'la')}, ${resto}. Se ${suceso.sin.length === 1 ? 'vuelve' : 'vuelven'} a poner.`;
    }
    case 'mas-pequenos':
      return `Ya se han probado todos los trozos. Ahora serán de ${deCuantas(suceso.largo)}.`;
    case 'acaba':
      return `No se puede quitar ninguna línea sola. Quedan ${suceso.quedan}, y se han hecho ${suceso.pruebas} pruebas.`;
    case 'nada-que-quitar':
      return 'No queda nada que probar por este camino. Puedes elegir tú varias líneas.';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-reductor-de-casos',
  iniciar: ({ programa, criterio, estrategia }) => {
    const veredicto = probar(programa);
    // Un programa que no falla no se puede reducir: se queda entero y la historia ya ha acabado.
    const falla = veredicto.clase === 'falla';
    const fallo = falla ? veredicto.fallo : 'desbordamiento';
    return {
      programa,
      criterio,
      estrategia,
      quedan: programa.map((_, lugar) => lugar + 1),
      objetivo: fallo,
      fallo,
      fallaEn: falla ? veredicto.linea : 0,
      trozos: Math.max(1, estrategia === 'de-una-en-una' ? programa.length : 2),
      turno: 0,
      pruebas: [],
      acabado: !falla || programa.length < 2,
    };
  },
  reducir,
  siguiente: ({ acabado }) => (acabado ? null : { tipo: 'prueba' }),
  describir,
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'lo que queda falla, y por lo que dice la mesa y donde dice',
      seCumple: ({ programa, quedan, fallo, fallaEn }) => {
        const veredicto = probar(textoDe(programa, quedan));
        if (veredicto.clase !== 'falla' || veredicto.fallo !== fallo) return false;
        return quedan[veredicto.linea - 1] === fallaEn;
      },
    },
    {
      nombre: 'si se exige el mismo fallo, es el del principio',
      seCumple: ({ criterio, objetivo, fallo }) => criterio === 'cualquier-fallo' || fallo === objetivo,
    },
    {
      nombre: 'las líneas que quedan son del programa y están en su orden',
      seCumple: ({ programa, quedan }) =>
        quedan.every(
          (numero, lugar) =>
            numero >= 1 && numero <= programa.length && (lugar === 0 || numero > (quedan[lugar - 1] ?? 0)),
        ),
    },
    {
      nombre: 'de las pruebas que se han hecho salen las líneas que quedan',
      seCumple: (estado) =>
        estado.pruebas.length === 0
          ? estado.quedan.length === estado.programa.length
          : pasosDe(estado).at(-1)?.quedan.join() === estado.quedan.join(),
    },
    {
      nombre: 'mientras no se acaba hay líneas que probar',
      seCumple: (estado) => estado.acabado || tocan(estado).length > 0,
    },
  ],
};
