/**
 * Dos o tres maneras de buscar el mismo patrón en el mismo texto, a la vez. En cada paso cada una mira una letra del
 * texto y la compara con la del patrón que tiene debajo. Si no casan, el patrón se mueve al empezar el paso siguiente:
 * así se ve primero qué ha fallado y después cuánto avanza.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { literal } from '#dominio/texto/marcado.ts';

export type Manera = 'ingenua' | 'kmp' | 'horspool';

export interface Configuracion {
  readonly texto: string;
  /** Entre una letra y las que tenga el texto. */
  readonly patron: string;
  readonly conHorspool: boolean;
}

export interface Mirada {
  /** Qué letra del texto y cuál del patrón, contando desde cero. */
  readonly letra: number;
  readonly casilla: number;
  readonly casa: boolean;
}

export interface Carril {
  readonly manera: Manera;
  /** Sobre qué letra del texto está la primera del patrón. */
  readonly sitio: number;
  /** Cuántas letras del patrón casan en este sitio. Horspool las cuenta desde el final. */
  readonly casan: number;
  /** De ellas, las que no se han mirado aquí porque ya se sabía que casaban. Solo KMP. */
  readonly sabidas: number;
  /** Cuántas veces se ha mirado cada letra del texto. */
  readonly miradas: readonly number[];
  readonly ultima: Mirada | null;
  readonly fin: 'encontrado' | 'no-esta' | null;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly carriles: readonly Carril[];
}

export interface Accion {
  readonly tipo: 'mirar';
}

export type Suceso =
  | {
      readonly tipo: 'mira';
      readonly manera: Manera;
      /** Cuánto se ha movido el patrón antes de mirar. */
      readonly avanza: number;
      readonly hay: string;
      readonly esperaba: string;
      readonly fin: Carril['fin'];
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'acabado' };

const letras = (texto: string): readonly string[] => Array.from(texto);

/** `fallo[j]`: cuántas letras siguen valiendo cuando ya casaban `j` y la siguiente no casa. */
export function funcionDeFallo(patron: string): readonly number[] {
  const suyas = letras(patron);
  const fallo = [-1];
  let j = -1;
  for (const letra of suyas) {
    while (j >= 0 && suyas[j] !== letra) j = fallo[j] ?? -1;
    j += 1;
    fallo.push(j);
  }
  return fallo;
}

/** Cuánto avanza Horspool si la letra del texto que hay sobre la última del patrón es esta. */
export function saltoDe(patron: string, letra: string): number {
  const suyas = letras(patron);
  return suyas.length - 1 - suyas.lastIndexOf(letra, suyas.length - 2);
}

/** Dónde queda el patrón después de un fallo. */
function mover(
  { texto, patron }: Configuracion,
  carril: Carril,
): Pick<Carril, 'sitio' | 'casan' | 'sabidas'> {
  const { manera, sitio, casan } = carril;
  if (manera === 'kmp') {
    const quedan = funcionDeFallo(patron)[casan] ?? -1;
    const sabidas = Math.max(quedan, 0);
    return { sitio: sitio + casan - quedan, casan: sabidas, sabidas };
  }
  const ultima = letras(texto)[sitio + letras(patron).length - 1] ?? '';
  // Con un patrón de una letra no hay ninguna antes de la última, y se avanza uno.
  const avanza = manera === 'horspool' && patron.length > 1 ? saltoDe(patron, ultima) : 1;
  return { sitio: sitio + avanza, casan: 0, sabidas: 0 };
}

function mirar(configuracion: Configuracion, antes: Carril): Carril {
  if (antes.fin !== null) return antes;
  const texto = letras(configuracion.texto);
  const patron = letras(configuracion.patron);
  const puesto = antes.ultima?.casa === false ? { ...antes, ...mover(configuracion, antes) } : antes;
  const casilla = antes.manera === 'horspool' ? patron.length - 1 - puesto.casan : puesto.casan;
  const letra = puesto.sitio + casilla;
  const casa = texto[letra] === patron[casilla];
  const despues: Carril = {
    ...puesto,
    casan: puesto.casan + (casa ? 1 : 0),
    miradas: puesto.miradas.map((veces, i) => veces + (i === letra ? 1 : 0)),
    ultima: { letra, casilla, casa },
  };
  if (despues.casan === patron.length) return { ...despues, fin: 'encontrado' };
  const cabe = casa || mover(configuracion, despues).sitio + patron.length <= texto.length;
  return cabe ? despues : { ...despues, fin: 'no-esta' };
}

export const total = ({ miradas }: Carril): number => miradas.reduce((suma, veces) => suma + veces, 0);

export const sinMirar = ({ miradas }: Carril): number => miradas.filter((veces) => veces === 0).length;

const NOMBRES: Readonly<Record<Manera, string>> = { ingenua: 'La ingenua', kmp: 'KMP', horspool: 'Horspool' };

const COMO: Readonly<Record<Manera, string>> = {
  ingenua: 'Cuando una letra no casa, avanza un sitio y vuelve a empezar por la primera del patrón.',
  kmp: 'Cuando una letra no casa, la tabla dice cuántas de las que casaban siguen valiendo, y sigue por ahí con la misma letra del texto.',
  horspool:
    'Empieza por la última letra del patrón. Al avanzar, la del texto que había debajo queda sobre una igual, o fuera si no hay ninguna.',
};

export const idDeLetra = (manera: Manera, letra: number): IdPieza => `${manera}/letra-${String(letra)}`;
export const idDePatron = (manera: Manera): IdPieza => `${manera}/patron`;

const veces = (cuantas: number): string => (cuantas === 1 ? '1 vez' : `${String(cuantas)} veces`);
const miradas = (cuantas: number): string => (cuantas === 1 ? '1 mirada' : `${String(cuantas)} miradas`);
const sitios = (cuantos: number): string => (cuantos === 1 ? 'un sitio' : `${String(cuantos)} sitios`);

/** Un espacio no se ve entre comillas. */
const laLetra = (letra: string): string => (letra === ' ' ? 'el espacio' : `la «${literal(letra)}»`);
const unaLetra = (letra: string): string => (letra === ' ' ? 'un espacio' : `una «${literal(letra)}»`);

function contarPatron({ configuracion: { patron, texto } }: Estado, carril: Carril): string {
  const { manera, casan, sabidas, ultima, fin } = carril;
  if (ultima === null) return 'Está al principio del texto y todavía no se ha comparado nada.';
  if (fin === 'encontrado') return 'Casan todas. Está aquí.';
  if (ultima.casa)
    return sabidas > 0
      ? `Casan ${String(casan)}. ${sabidas === 1 ? 'La primera no se ha mirado' : `Las ${String(sabidas)} primeras no se han mirado`} en este sitio, porque la tabla ya decía que valían.`
      : `Casan ${String(casan)}, ${manera === 'horspool' ? 'contando desde el final' : 'contando desde el principio'}.`;
  const destino = mover({ patron, texto, conHorspool: true }, carril);
  const falla = `Esperaba ${unaLetra(letras(patron)[ultima.casilla] ?? '')}.`;
  if (fin === 'no-esta') return `${falla} Más a la derecha ya no cabe, así que no está.`;
  const avance = `Ahora avanzará ${sitios(destino.sitio - carril.sitio)}`;
  return manera === 'kmp' && destino.sabidas > 0
    ? `${falla} ${avance}, y ${destino.sabidas === 1 ? 'una letra seguirá valiendo' : `${String(destino.sabidas)} letras seguirán valiendo`}.`
    : `${falla} ${avance}.`;
}

function contarLetra(carril: Carril, letra: number): string {
  const cuantas = carril.miradas[letra] ?? 0;
  if (cuantas > 1)
    return `La ha mirado ${veces(cuantas)}, una por cada vez que el patrón se ha comparado con ella.`;
  if (cuantas === 1) return 'La ha mirado una vez.';
  return carril.fin === null ? 'Todavía no la ha mirado.' : 'Ha acabado sin mirarla.';
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const carril = estado.carriles.find(({ manera }) => id === manera || id.startsWith(`${manera}/`));
  if (carril === undefined) return null;
  const { manera, sitio, casan, fin } = carril;
  const texto = letras(estado.configuracion.texto);
  if (id === manera)
    return {
      id,
      padre: null,
      nombre: NOMBRES[manera],
      valor: miradas(total(carril)),
      explicacion: COMO[manera],
      cifras: [
        {
          nombre:
            fin === null ? 'Letras del texto que no ha mirado todavía' : 'Letras del texto que no ha mirado',
          valor: `${String(sinMirar(carril))} de ${String(texto.length)}`,
          categoria: 'ilustracion',
        },
        { nombre: 'La más mirada', valor: veces(Math.max(...carril.miradas)), categoria: 'ilustracion' },
      ],
      partes: [...texto.map((_, letra) => idDeLetra(manera, letra)), idDePatron(manera)],
      relaciones: [],
    };
  const comun = { id, padre: manera, partes: [], relaciones: [] } as const;
  if (id === idDePatron(manera))
    return {
      ...comun,
      nombre: `El patrón de ${manera === 'ingenua' ? 'la ingenua' : NOMBRES[manera]}`,
      valor: `en la letra ${String(sitio + 1)}, casan ${String(casan)}`,
      explicacion: contarPatron(estado, carril),
    };
  const letra = texto.findIndex((_, i) => id === idDeLetra(manera, i));
  if (letra < 0) return null;
  const cuantas = carril.miradas[letra] ?? 0;
  return {
    ...comun,
    nombre: `Letra ${String(letra + 1)} del texto, ${texto[letra] === ' ' ? 'un espacio' : `«${literal(texto[letra] ?? '')}»`}`,
    valor: cuantas === 0 ? 'sin mirar' : `mirada ${veces(cuantas)}`,
    explicacion: contarLetra(carril, letra),
  };
}

const todas = (estado: Estado): readonly IdPieza[] =>
  estado.carriles.flatMap(({ manera }) => [manera, ...(examinar(estado, manera)?.partes ?? [])]);

const siguiente = ({ carriles }: Estado): Accion | null =>
  carriles.some(({ fin }) => fin === null) ? { tipo: 'mirar' } : null;

/** Dónde aparece por primera vez, o -1. */
export const primeraVez = ({ texto, patron }: Configuracion): number =>
  letras(texto).findIndex(
    (_, i) =>
      letras(texto)
        .slice(i, i + letras(patron).length)
        .join('') === patron,
  );

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-kmp-paso-a-paso',
  iniciar: (configuracion) => {
    const maneras: readonly Manera[] = configuracion.conHorspool
      ? ['ingenua', 'kmp', 'horspool']
      : ['ingenua', 'kmp'];
    return {
      configuracion,
      carriles: maneras.map((manera) => ({
        manera,
        sitio: 0,
        casan: 0,
        sabidas: 0,
        miradas: letras(configuracion.texto).map(() => 0),
        ultima: null,
        fin: null,
      })),
    };
  },
  reducir: (antes) => {
    if (siguiente(antes) === null) return { estado: antes, sucesos: [{ tipo: 'acabado' }] };
    const { configuracion } = antes;
    const estado: Estado = {
      ...antes,
      carriles: antes.carriles.map((carril) => mirar(configuracion, carril)),
    };
    const cambiadas = todas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
    const sucesos = estado.carriles.flatMap(({ manera, sitio, ultima, fin }, i): readonly Suceso[] => {
      const suyo = antes.carriles[i];
      if (suyo?.fin !== null || ultima === null) return [];
      return [
        {
          tipo: 'mira',
          manera,
          avanza: sitio - suyo.sitio,
          hay: letras(configuracion.texto)[ultima.letra] ?? '',
          esperaba: letras(configuracion.patron)[ultima.casilla] ?? '',
          fin,
          piezas: cambiadas.filter((id) => id === manera || id.startsWith(`${manera}/`)),
        },
      ];
    });
    return { estado, sucesos };
  },
  siguiente,
  describir: () => 'Cada una mira una letra más',
  narrar: (suceso) => {
    if (suceso.tipo === 'acabado') return { texto: 'Ya han acabado todas.' };
    const { manera, avanza, hay, esperaba, fin, piezas } = suceso;
    const ve =
      hay === esperaba
        ? `ve que casa ${laLetra(hay)}`
        : `ve ${unaLetra(hay)} donde esperaba ${unaLetra(esperaba)}`;
    const acaba =
      fin === 'encontrado'
        ? ' Lo ha encontrado.'
        : fin === 'no-esta'
          ? ' Ya no cabe más a la derecha, y acaba.'
          : '';
    return {
      texto: `${NOMBRES[manera]} ${avanza > 0 ? `avanza ${sitios(avanza)} y ` : ''}${ve}.${acaba}`,
      piezas,
    };
  },
  piezas: ({ carriles }) => carriles.map(({ manera }) => manera),
  examinar,
  invariantes: [
    {
      nombre: 'ninguna deja atrás la primera aparición',
      seCumple: ({ configuracion, carriles }) => {
        const primera = primeraVez(configuracion);
        return carriles.every(({ sitio, fin }) =>
          primera < 0 ? fin !== 'encontrado' : sitio <= primera && (fin === null || sitio === primera),
        );
      },
    },
    {
      nombre: 'las letras que se dan por buenas son las del texto',
      seCumple: ({ configuracion, carriles }) => {
        const texto = letras(configuracion.texto);
        const patron = letras(configuracion.patron);
        return carriles.every(({ manera, sitio, casan }) =>
          patron.every(
            (letra, j) =>
              (manera === 'horspool' ? j < patron.length - casan : j >= casan) || letra === texto[sitio + j],
          ),
        );
      },
    },
    {
      nombre: 'KMP no mira más del doble de letras de las que ha leído',
      seCumple: ({ carriles }) =>
        carriles.every(
          (carril) =>
            carril.manera !== 'kmp' || total(carril) <= 2 * (carril.miradas.length - sinMirar(carril)),
        ),
    },
  ],
};
