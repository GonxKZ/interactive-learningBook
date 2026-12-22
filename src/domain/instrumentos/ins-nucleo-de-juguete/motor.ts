/**
 * Un núcleo fuera de orden reducido a cuatro números: cuántas instrucciones entran por ciclo, cuántas caben
 * en la ventana, cuántas unidades hay de cada clase y cuántas se retiran por ciclo.
 *
 * El programa ya llega renombrado, así que lo único que hace esperar a una instrucción es un dato, una
 * unidad ocupada o no haber entrado todavía.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Clase, Instruccion } from './programas.ts';

export type Unidades = Readonly<Record<Clase, number>>;

export interface Configuracion {
  readonly programa: readonly Instruccion[];
  /** Cuántas entran por ciclo. */
  readonly ancho: number;
  /** Cuántas caben dentro, contando las que han terminado y no se han retirado. */
  readonly ventana: number;
  /** Cuántas pueden empezar por ciclo de cada clase. */
  readonly unidades: Unidades;
  /** Cuántas se retiran por ciclo como mucho. */
  readonly retiro: number;
}

export type Fase = 'fuera' | 'espera' | 'en-marcha' | 'hecha' | 'retirada';

export interface EnElNucleo {
  readonly fase: Fase;
  /** Ciclo en el que su resultado estará listo. */
  readonly acaba: number | null;
}

export interface Estado extends Configuracion {
  readonly ciclo: number;
  readonly instrucciones: readonly EnElNucleo[];
  /** Las que, en este ciclo, tenían todos sus datos y se han quedado sin unidad. */
  readonly sinUnidad: readonly number[];
}

export interface Accion {
  readonly tipo: 'ciclo';
}

/** Por qué no entra la siguiente: no queda ninguna, ya han entrado bastantes o no cabe en la ventana. */
export type Tope = 'ninguna' | 'ancho' | 'ventana';

export type Suceso =
  | {
      readonly tipo: 'ciclo';
      readonly ciclo: number;
      readonly acaban: readonly number[];
      readonly retiran: readonly number[];
      readonly empiezan: readonly number[];
      readonly entran: readonly number[];
      readonly sinUnidad: readonly number[];
      readonly tope: Tope;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'nada-que-hacer' };

const CLASES = ['suma', 'multiplicacion', 'lectura'] as const satisfies readonly Clase[];

const FUERA: EnElNucleo = { fase: 'fuera', acaba: null };

const iniciar = (configuracion: Configuracion): Estado => ({
  ...configuracion,
  ciclo: 0,
  instrucciones: configuracion.programa.map(() => FUERA),
  sinUnidad: [],
});

const lugaresEn = ({ instrucciones }: Estado, ...fases: readonly Fase[]): readonly number[] =>
  instrucciones.flatMap(({ fase }, lugar) => (fases.includes(fase) ? [lugar] : []));

export const terminado = ({ instrucciones }: Estado): boolean =>
  instrucciones.every(({ fase }) => fase === 'retirada');

/** Las que están dentro: han entrado y no se han retirado. */
export const dentro = (estado: Estado): readonly number[] =>
  lugaresEn(estado, 'espera', 'en-marcha', 'hecha');

/** De las que usa, las que todavía no han dado su resultado. */
export function leFaltan({ programa, instrucciones }: Estado, lugar: number): readonly number[] {
  return (programa[lugar]?.usa ?? []).filter((otra) => {
    const fase = instrucciones[otra]?.fase;
    return fase !== 'hecha' && fase !== 'retirada';
  });
}

const conFase = (estado: Estado, cuales: readonly number[], fase: Fase): Estado => ({
  ...estado,
  instrucciones: estado.instrucciones.map((cada, lugar) =>
    cuales.includes(lugar) ? { ...cada, fase } : cada,
  ),
});

/** Las más antiguas que han terminado sin ninguna pendiente delante, hasta donde llega el retiro. */
function retirables(estado: Estado): readonly number[] {
  const pendiente = estado.instrucciones.findIndex(({ fase }) => fase !== 'hecha' && fase !== 'retirada');
  return lugaresEn(estado, 'hecha')
    .filter((lugar) => pendiente === -1 || lugar < pendiente)
    .slice(0, estado.retiro);
}

/** Reparte las unidades entre las que tienen sus datos, empezando por la más antigua. */
function repartir(estado: Estado): {
  readonly empiezan: readonly number[];
  readonly sinUnidad: readonly number[];
} {
  const quedan: Record<Clase, number> = { ...estado.unidades };
  const empiezan: number[] = [];
  const sinUnidad: number[] = [];
  for (const lugar of lugaresEn(estado, 'espera')) {
    const clase = estado.programa[lugar]?.clase;
    if (clase === undefined || leFaltan(estado, lugar).length > 0) continue;
    if (quedan[clase] > 0) {
      quedan[clase] -= 1;
      empiezan.push(lugar);
    } else sinUnidad.push(lugar);
  }
  return { empiezan, sinUnidad };
}

/** Las que entran en este ciclo y qué ha impedido que entre una más. */
function queEntran(estado: Estado): { readonly entran: readonly number[]; readonly tope: Tope } {
  const fuera = lugaresEn(estado, 'fuera');
  const huecos = Math.max(0, estado.ventana - dentro(estado).length);
  const entran = fuera.slice(0, Math.min(estado.ancho, huecos));
  if (entran.length === fuera.length) return { entran, tope: 'ninguna' };
  return { entran, tope: huecos < estado.ancho ? 'ventana' : 'ancho' };
}

function empezar(estado: Estado): readonly [Estado, readonly number[]] {
  const { empiezan, sinUnidad } = repartir(estado);
  const instrucciones = estado.instrucciones.map((cada, lugar): EnElNucleo =>
    empiezan.includes(lugar)
      ? { fase: 'en-marcha', acaba: estado.ciclo + (estado.programa[lugar]?.tarda ?? 1) }
      : cada,
  );
  return [{ ...estado, instrucciones, sinUnidad }, empiezan];
}

function pasarCiclo(estado: Estado): Transicion<Estado, Suceso> {
  if (terminado(estado)) return { estado, sucesos: [{ tipo: 'nada-que-hacer' }] };
  const ciclo = estado.ciclo + 1;
  const retiran = retirables(estado);
  const retiradas = conFase({ ...estado, ciclo }, retiran, 'retirada');
  const acaban = lugaresEn(retiradas, 'en-marcha').filter(
    (lugar) => retiradas.instrucciones[lugar]?.acaba === ciclo,
  );
  const [empezadas, empiezan] = empezar(conFase(retiradas, acaban, 'hecha'));
  const { entran, tope } = queEntran(empezadas);
  const siguiente = conFase(empezadas, entran, 'espera');
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'ciclo',
        ciclo,
        acaban,
        retiran,
        empiezan,
        entran,
        sinUnidad: siguiente.sinUnidad,
        tope,
        piezas: piezasDe(siguiente).filter((id) => haCambiado(examinar(estado, id), examinar(siguiente, id))),
      },
    ],
  };
}

/** «la 3», «de la 3 a la 9» o «la 3, la 5 y la 9». */
export function cuales(lugares: readonly number[]): string {
  const numeros = lugares.map((lugar) => lugar + 1);
  const [primero = 0] = numeros;
  const ultimo = numeros.at(-1) ?? primero;
  if (numeros.length > 2 && ultimo - primero === numeros.length - 1) return `de la ${primero} a la ${ultimo}`;
  const nombradas = numeros.map((numero) => `la ${numero}`);
  return nombradas.length < 2
    ? nombradas.join('')
    : `${nombradas.slice(0, -1).join(', ')} y ${nombradas.at(-1) ?? ''}`;
}

const TOPES: Readonly<Record<Tope, string>> = {
  ninguna: '',
  ancho: '',
  ventana: ' La siguiente no cabe, porque la ventana está llena.',
};

function narrarCiclo({
  ciclo,
  acaban,
  retiran,
  empiezan,
  entran,
  sinUnidad,
  tope,
}: Suceso & { tipo: 'ciclo' }): string {
  const frase = (lugares: readonly number[], una: string, varias: string): readonly string[] =>
    lugares.length === 0 ? [] : [`${lugares.length === 1 ? una : varias} ${cuales(lugares)}`];
  const frases = [
    ...frase(retiran, 'se retira', 'se retiran'),
    ...frase(acaban, 'acaba', 'acaban'),
    ...frase(empiezan, 'empieza', 'empiezan'),
    ...frase(sinUnidad, 'se queda sin unidad', 'se quedan sin unidad'),
    ...frase(entran, 'entra', 'entran'),
  ];
  return `Ciclo ${ciclo}: ${frases.length === 0 ? 'no se mueve ninguna' : frases.join('; ')}.${TOPES[tope]}`;
}

const DONDE: Readonly<Record<Fase, IdPieza>> = {
  fuera: 'por-entrar',
  espera: 'ventana',
  'en-marcha': 'ventana',
  hecha: 'ventana',
  retirada: 'retiradas',
};

const FASES: Readonly<Record<Fase, string>> = {
  fuera: 'sin entrar',
  espera: 'espera',
  'en-marcha': 'en marcha',
  hecha: 'hecha, sin retirar',
  retirada: 'retirada',
};

const UNIDADES: Readonly<Record<Clase, { readonly nombre: string; readonly varias: string }>> = {
  suma: { nombre: 'Unidades de suma', varias: 'sumas' },
  multiplicacion: { nombre: 'Unidades de multiplicación', varias: 'multiplicaciones' },
  lectura: { nombre: 'Unidades de lectura', varias: 'lecturas' },
};

const deInstruccion = (lugar: number): IdPieza => `instruccion/${lugar + 1}`;
const deUnidad = (clase: Clase): IdPieza => `unidades/${clase}`;

function comoEsta(estado: Estado, lugar: number, { fase, acaba }: EnElNucleo): string {
  switch (fase) {
    case 'fuera':
      return 'Todavía no ha entrado en la ventana, así que el núcleo no sabe que existe.';
    case 'espera': {
      const faltan = leFaltan(estado, lugar);
      if (faltan.length > 0) return `Espera el resultado de ${cuales(faltan)}.`;
      return estado.sinUnidad.includes(lugar)
        ? 'Tiene sus datos, pero en este ciclo no quedaba ninguna unidad para ella.'
        : 'Tiene sus datos y podrá empezar en el próximo ciclo si hay una unidad libre.';
    }
    case 'en-marcha':
      return `Su resultado estará listo en el ciclo ${acaba ?? 0}.`;
    case 'hecha':
      return 'Ha terminado y sigue ocupando su sitio en la ventana, hasta que se retiren todas las de delante.';
    case 'retirada':
      return 'Es definitiva. Ha dejado su sitio en la ventana a otra.';
  }
}

function examinarInstruccion(estado: Estado, lugar: number): PiezaViva | null {
  const cada = estado.instrucciones[lugar];
  const instruccion = estado.programa[lugar];
  if (cada === undefined || instruccion === undefined) return null;
  const relaciones: RelacionViva[] =
    cada.fase === 'espera'
      ? leFaltan(estado, lugar).map((otra) => ({
          tipo: 'espera',
          hacia: deInstruccion(otra),
          explicacion: 'Usa su resultado, que todavía no está.',
        }))
      : [];
  if (cada.fase === 'en-marcha' || estado.sinUnidad.includes(lugar))
    relaciones.push({
      tipo: 'necesita',
      hacia: deUnidad(instruccion.clase),
      explicacion: 'Es la clase de unidad que sabe hacerla.',
    });
  return {
    id: deInstruccion(lugar),
    padre: DONDE[cada.fase],
    nombre: `${lugar + 1}: \`${instruccion.texto}\``,
    valor: FASES[cada.fase],
    explicacion: comoEsta(estado, lugar, cada),
    partes: [],
    relaciones,
  };
}

function examinarUnidad(estado: Estado, clase: Clase): PiezaViva {
  const { nombre, varias } = UNIDADES[clase];
  const cuantas = estado.unidades[clase];
  const enMarcha = lugaresEn(estado, 'en-marcha').filter((lugar) => estado.programa[lugar]?.clase === clase);
  return {
    id: deUnidad(clase),
    padre: 'unidades',
    nombre,
    valor: `${cuantas}, con ${enMarcha.length} en marcha`,
    explicacion: `En cada ciclo pueden empezar ${cuantas} ${varias} como mucho, hayan acabado o no las de antes.`,
    termino: 'puerto-de-ejecucion',
    partes: [],
    relaciones: [],
  };
}

const partesDe = (estado: Estado, id: IdPieza): readonly IdPieza[] =>
  id === 'unidades'
    ? CLASES.map(deUnidad)
    : estado.instrucciones.flatMap(({ fase }, lugar) => (DONDE[fase] === id ? [deInstruccion(lugar)] : []));

function comoVaLaVentana(estado: Estado): string {
  const sinDatos = lugaresEn(estado, 'espera').filter((lugar) => leFaltan(estado, lugar).length > 0);
  const hechas = lugaresEn(estado, 'hecha');
  return `Esperan un dato ${sinDatos.length}, se han quedado sin unidad ${estado.sinUnidad.length} y han terminado sin retirarse ${hechas.length}.`;
}

const GRUPOS = ['por-entrar', 'ventana', 'unidades', 'retiradas'] as const;

function examinarGrupo(estado: Estado, id: IdPieza): PiezaViva | null {
  const partes = partesDe(estado, id);
  const comun = { id, padre: null, partes, relaciones: [] };
  switch (id) {
    case 'por-entrar':
      return {
        ...comun,
        nombre: 'Por entrar',
        valor: String(partes.length),
        explicacion: `Lo que queda del programa. Entran por orden, ${estado.ancho} por ciclo como mucho.`,
      };
    case 'ventana':
      return {
        ...comun,
        nombre: 'Ventana',
        valor: `${partes.length} de ${estado.ventana}`,
        explicacion: comoVaLaVentana(estado),
        termino: 'bufer-de-reordenacion',
      };
    case 'unidades':
      return {
        ...comun,
        nombre: 'Unidades',
        valor: `${CLASES.reduce((total, clase) => total + estado.unidades[clase], 0)} en total`,
        explicacion:
          'Las partes del núcleo que hacen el trabajo. Cada una sabe hacer una clase de operación.',
      };
    case 'retiradas':
      return {
        ...comun,
        nombre: 'Retiradas',
        valor: `${partes.length} de ${estado.programa.length}`,
        explicacion: `Las que ya son definitivas, en el orden del programa. Salen ${estado.retiro} por ciclo como mucho.`,
        termino: 'retiro',
      };
    default:
      return null;
  }
}

const esClase = (nombre: string): nombre is Clase => CLASES.some((clase) => clase === nombre);

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [grupo = '', cual] = id.split('/');
  if (cual === undefined) return examinarGrupo(estado, id);
  if (grupo === 'instruccion') return examinarInstruccion(estado, Number(cual) - 1);
  return grupo === 'unidades' && esClase(cual) ? examinarUnidad(estado, cual) : null;
}

const piezasDe = (estado: Estado): readonly IdPieza[] =>
  GRUPOS.flatMap((grupo) => [grupo, ...partesDe(estado, grupo)]);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-nucleo-de-juguete',
  iniciar,
  reducir: pasarCiclo,
  siguiente: (estado) => (terminado(estado) ? null : { tipo: 'ciclo' }),
  describir: (_, estado) => `Pasa al ciclo ${estado.ciclo + 1}`,
  reloj: { momento: ({ ciclo }) => ciclo, describir: (ciclo) => `ciclo ${ciclo}` },
  narrar: (suceso) =>
    suceso.tipo === 'ciclo'
      ? { texto: narrarCiclo(suceso), piezas: suceso.piezas }
      : { texto: 'Ya se han retirado todas. No va a cambiar nada más.' },
  piezas: () => GRUPOS,
  examinar,
  invariantes: [
    {
      nombre: 'nunca hay dentro más instrucciones que sitios en la ventana',
      seCumple: (estado) => dentro(estado).length <= estado.ventana,
    },
    {
      nombre: 'se entra y se retira en el orden del programa',
      seCumple: ({ instrucciones }) => {
        const tramos = instrucciones.map(({ fase }) => (fase === 'retirada' ? 0 : fase === 'fuera' ? 2 : 1));
        return tramos.every((tramo, lugar) => lugar === 0 || tramo >= (tramos[lugar - 1] ?? 0));
      },
    },
    {
      nombre: 'ninguna empieza antes de tener los resultados que usa',
      seCumple: (estado) =>
        lugaresEn(estado, 'en-marcha', 'hecha', 'retirada').every(
          (lugar) => leFaltan(estado, lugar).length === 0,
        ),
    },
  ],
};
