/** El motor del diagrama de ciclos: el lector mueve líneas y cambia registros, y el dibujo se rehace. */
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  Motor,
  Narracion,
  PiezaViva,
  RelacionViva,
  Transicion,
} from '#dominio/laboratorios/nucleo/motor.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { ETAPAS, dibujar, etapaEn } from './diagrama.ts';
import type { Diagrama, Etapa, Fila, Tramo, Uso } from './diagrama.ts';
import {
  calculaLoMismo,
  esRegistro,
  escribirInstruccion,
  leerInstruccion,
  loQueCalcula,
  quedaEn,
} from './programa.ts';
import type { Instruccion, Registro } from './programa.ts';

export interface Configuracion {
  readonly programa: readonly string[];
  /** Si el resultado de EX y el de MEM llegan a EX sin pasar por el banco de registros. */
  readonly atajos: boolean;
  /** Los registros que importan al acabar. Los demás se pueden pisar. */
  readonly salidas: readonly Registro[];
}

export interface Linea {
  /** La acompaña aunque cambie de sitio: `i3` es la que empezó la tercera. */
  readonly id: string;
  readonly instruccion: Instruccion;
}

export interface Estado {
  readonly atajos: boolean;
  readonly salidas: readonly Registro[];
  readonly original: readonly Linea[];
  readonly programa: readonly Linea[];
  readonly diagrama: Diagrama;
  /** El último ciclo que se ha visto; 0 antes de empezar. */
  readonly ciclo: number;
}

export type Hueco = 'rd' | 'rs1' | 'rs2';

export type Accion =
  | { readonly tipo: 'avanzar' }
  /** `a` es el sitio que ocupará, contando desde 0. */
  | { readonly tipo: 'mover'; readonly linea: string; readonly a: number }
  | {
      readonly tipo: 'cambiar-registro';
      readonly linea: string;
      readonly hueco: Hueco;
      readonly registro: string;
    }
  | { readonly tipo: 'volver-al-original' };

export type Suceso =
  | {
      readonly tipo: 'ciclo';
      readonly ciclo: number;
      readonly dentro: number;
      readonly avisos: readonly string[];
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'programa';
      readonly cambio: string;
      readonly antes: number;
      readonly ahora: number;
      readonly calculaLoMismo: boolean;
      /** Si el reloj había empezado a andar: al cambiar el programa vuelve al principio. */
      readonly rebobina: boolean;
      /** Todo lo que ha cambiado: al mover una línea se corren las demás. */
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

/** Las de primer nivel. Las instrucciones son partes del programa, y las etapas, de cada instrucción. */
const PIEZAS: readonly IdPieza[] = ['programa', 'cuentas', 'resultado'];

const instruccionesDe = (lineas: readonly Linea[]): readonly Instruccion[] =>
  lineas.map(({ instruccion }) => instruccion);

const textoDe = ({ instruccion }: Linea): string => `\`${escribirInstruccion(instruccion)}\``;

function iniciar({ programa, atajos, salidas }: Configuracion): Estado {
  if (programa.length === 0) throw new RangeError('El diagrama necesita alguna instrucción');
  const original = programa.map((texto, indice): Linea => {
    const instruccion = leerInstruccion(texto);
    if (instruccion === null) throw new RangeError(`El diagrama no entiende «${texto}»`);
    return { id: `i${String(indice + 1)}`, instruccion };
  });
  return {
    atajos,
    salidas,
    original,
    programa: original,
    diagrama: dibujar(instruccionesDe(original), atajos),
    ciclo: 0,
  };
}

const sigueIgual = ({ original, programa, salidas }: Estado): boolean =>
  calculaLoMismo(instruccionesDe(original), instruccionesDe(programa), salidas);

const todasLasPiezas = ({ original }: Estado): readonly IdPieza[] => [
  ...PIEZAS,
  ...original.flatMap(({ id }) => [id, ...ETAPAS.map((etapa) => `${id}/${etapa.toLowerCase()}`)]),
];

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todasLasPiezas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

const noProcede = (estado: Estado, motivo: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

function conPrograma(estado: Estado, programa: readonly Linea[], cambio: string): Transicion<Estado, Suceso> {
  const nuevo: Estado = {
    ...estado,
    programa,
    diagrama: dibujar(instruccionesDe(programa), estado.atajos),
    ciclo: 0,
  };
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'programa',
        cambio,
        antes: estado.diagrama.ciclos,
        ahora: nuevo.diagrama.ciclos,
        calculaLoMismo: sigueIgual(nuevo),
        rebobina: estado.ciclo > 0,
        piezas: cambiadas(estado, nuevo),
      },
    ],
  };
}

/** Lo que merece la pena contar de una instrucción en un ciclo: que espera, que recibe algo o que acaba. */
function avisosDe(estado: Estado, indice: number, ciclo: number): readonly string[] {
  const linea = estado.programa[indice];
  const fila = estado.diagrama.filas[indice];
  if (linea === undefined || fila === undefined) return [];
  const { tramos, espera, usa } = fila;
  const culpable = espera === null ? undefined : estado.programa[espera.a];
  if (espera !== null && culpable !== undefined && ciclo > tramos.ID[0] && ciclo <= tramos.ID[1]) {
    const falta = estado.atajos ? 'aún no tiene' : 'aún no ha escrito';
    return [`${textoDe(linea)} se queda en ID porque ${textoDe(culpable)} ${falta} \`${espera.registro}\`.`];
  }
  if (ciclo === tramos.EX[0]) {
    const porAtajo = usa.filter(({ atajo }) => atajo !== null).map(({ registro }) => `\`${registro}\``);
    if (porAtajo.length === 0) return [];
    const como = porAtajo.length === 1 ? 'por un atajo' : 'por dos atajos';
    return [`${textoDe(linea)} recibe ${porAtajo.join(' y ')} ${como}.`];
  }
  if (ciclo !== tramos.WB[0]) return [];
  return [`${textoDe(linea)} ${comoTermina(linea.instruccion)}.`];
}

function comoTermina({ rd }: Instruccion): string {
  if (rd === null) return 'termina';
  return rd === 'zero'
    ? 'termina, y su resultado se pierde, porque `zero` siempre vale 0'
    : `escribe \`${rd}\` y termina`;
}

function avanzar(estado: Estado): Transicion<Estado, Suceso> {
  const { programa, diagrama } = estado;
  if (estado.ciclo >= diagrama.ciclos) return noProcede(estado, 'Ya han terminado todas las instrucciones.');
  const ciclo = estado.ciclo + 1;
  const dentro = diagrama.filas.filter((fila) => etapaEn(fila, ciclo) !== null).length;
  const avisos = programa.flatMap((_, indice) => avisosDe(estado, indice, ciclo));
  const nuevo: Estado = { ...estado, ciclo };
  return {
    estado: nuevo,
    sucesos: [{ tipo: 'ciclo', ciclo, dentro, avisos, piezas: cambiadas(estado, nuevo) }],
  };
}

function mover(estado: Estado, id: string, a: number): Transicion<Estado, Suceso> {
  const { programa } = estado;
  const linea = programa.find((una) => una.id === id);
  if (linea === undefined) return noProcede(estado, `No hay ninguna instrucción \`${id}\`.`);
  if (!Number.isInteger(a) || a < 0 || a >= programa.length)
    return noProcede(estado, `El programa solo tiene ${String(programa.length)} líneas.`);
  if (programa.indexOf(linea) === a) return noProcede(estado, `${textoDe(linea)} ya está en ese sitio.`);
  const demas = programa.filter((una) => una !== linea);
  const movido = [...demas.slice(0, a), linea, ...demas.slice(a)];
  return conPrograma(estado, movido, `${textoDe(linea)} pasa a la línea ${String(a + 1)}.`);
}

function cambiarRegistro(
  estado: Estado,
  { linea: id, hueco, registro }: Extract<Accion, { tipo: 'cambiar-registro' }>,
): Transicion<Estado, Suceso> {
  const linea = estado.programa.find((una) => una.id === id);
  if (linea === undefined) return noProcede(estado, `No hay ninguna instrucción \`${id}\`.`);
  if (!esRegistro(registro)) return noProcede(estado, `No hay ningún registro \`${registro}\`.`);
  const actual = linea.instruccion[hueco];
  if (actual === null) return noProcede(estado, `${textoDe(linea)} no tiene ese registro.`);
  if (actual === registro) return noProcede(estado, `${textoDe(linea)} ya usa \`${registro}\` ahí.`);
  const nueva: Linea = { id, instruccion: { ...linea.instruccion, [hueco]: registro } };
  const programa = estado.programa.map((una) => (una === linea ? nueva : una));
  return conPrograma(estado, programa, `${textoDe(linea)} pasa a ser ${textoDe(nueva)}.`);
}

const comoTexto = (lineas: readonly Linea[]): string => lineas.map(textoDe).join('\n');

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'avanzar') return avanzar(estado);
  if (accion.tipo === 'mover') return mover(estado, accion.linea, accion.a);
  if (accion.tipo === 'cambiar-registro') return cambiarRegistro(estado, accion);
  if (comoTexto(estado.programa) === comoTexto(estado.original))
    return noProcede(estado, 'El programa ya es el del principio.');
  return conPrograma(estado, estado.original, 'El programa vuelve a ser el del principio.');
}

const CUANTOS = ['ninguno', 'uno', 'dos', 'tres', 'cuatro', 'cinco'];
const cuantos = (numero: number): string => CUANTOS[numero] ?? String(numero);

function comoCambian(antes: number, ahora: number): string {
  if (antes === ahora) return `Siguen siendo ${String(ahora)} ciclos`;
  const diferencia = `${cuantos(Math.abs(ahora - antes))} ${ahora < antes ? 'menos' : 'más'}`;
  return `Ahora son ${String(ahora)} ciclos, ${diferencia}`;
}

function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'no-procede') return { texto: suceso.motivo };
  if (suceso.tipo === 'programa') {
    const { cambio, antes, ahora, piezas } = suceso;
    const resultado = suceso.calculaLoMismo
      ? 'y el resultado es el del principio'
      : 'pero el resultado ha cambiado';
    const reloj = suceso.rebobina ? ' El reloj vuelve al principio.' : '';
    return {
      texto: `${cambio} ${comoCambian(antes, ahora)}, ${resultado}.${reloj}`,
      piezas,
    };
  }
  const { ciclo, dentro, avisos, piezas } = suceso;
  const cuantas = dentro === 1 ? 'Hay una instrucción' : `Hay ${String(dentro)} instrucciones`;
  const contado = avisos.length === 0 ? `${cuantas} en el cauce.` : avisos.join(' ');
  return { texto: `Ciclo ${String(ciclo)}. ${contado}`, piezas };
}

function describir(accion: Accion, { programa, ciclo }: Estado): string {
  const nombre = (id: string): string => {
    const linea = programa.find((una) => una.id === id);
    return linea === undefined ? `\`${id}\`` : textoDe(linea);
  };
  switch (accion.tipo) {
    case 'avanzar':
      return `Pasa el ciclo ${String(ciclo + 1)}`;
    case 'mover':
      return `Mueve ${nombre(accion.linea)} a la línea ${String(accion.a + 1)}`;
    case 'cambiar-registro':
      return `Pone \`${accion.registro}\` en ${nombre(accion.linea)}`;
    case 'volver-al-original':
      return 'Vuelve al programa del principio';
  }
}

const QUE_HACE: Readonly<Record<Etapa, string>> = {
  IF: 'Busca la instrucción en la memoria.',
  ID: 'Mira qué instrucción es y lee sus registros del banco.',
  EX: 'Hace la cuenta en la ALU. Aquí hacen falta los operandos.',
  MEM: 'Lee o escribe en la memoria. Las que no son `lw` ni `sw` pasan sin hacer nada.',
  WB: 'Escribe el resultado en el banco de registros, en la primera mitad del ciclo. Las `sw` pasan sin hacer nada.',
};

function escribirTramo([primero, ultimo]: Tramo): string {
  if (primero === ultimo) return `ciclo ${String(primero)}`;
  return `ciclos ${String(primero)} ${ultimo === primero + 1 ? 'y' : 'a'} ${String(ultimo)}`;
}

function examinarEtapa({ id }: Linea, { tramos, espera }: Fila, nombre: string): PiezaViva | null {
  const etapa = ETAPAS.find((una) => una.toLowerCase() === nombre);
  if (etapa === undefined) return null;
  const tramo = tramos[etapa];
  const deMas = tramo[1] - tramo[0];
  const motivo =
    etapa === 'ID' && espera !== null
      ? `esperando \`${espera.registro}\``
      : 'porque la de delante no se mueve';
  const parada =
    deMas === 0
      ? ''
      : ` Se queda ${deMas === 1 ? 'un ciclo' : `${cuantos(deMas)} ciclos`} de más, ${motivo}.`;
  return {
    id: `${id}/${nombre}`,
    padre: id,
    nombre: etapa,
    valor: escribirTramo(tramo),
    explicacion: `${QUE_HACE[etapa]}${parada}`,
    termino: 'etapa-de-segmentacion',
    partes: [],
    relaciones: [],
  };
}

const POR_DONDE = {
  EX: 'le llega por el atajo de detrás de EX',
  MEM: 'le llega por el atajo de detrás de MEM',
} as const;

const porDonde = (atajo: Uso['atajo']): string => (atajo === null ? 'ya está en el banco' : POR_DONDE[atajo]);

function comoEsta(fila: Fila, ciclo: number): string {
  const etapa = etapaEn(fila, ciclo);
  if (etapa === null) return ciclo < fila.tramos.IF[0] ? 'sin entrar' : 'terminada';
  return ciclo > fila.tramos[etapa][0] ? `espera en ${etapa}` : `en ${etapa}`;
}

function examinarLinea(estado: Estado, indice: number): PiezaViva | null {
  const linea = estado.programa[indice];
  const fila = estado.diagrama.filas[indice];
  if (linea === undefined || fila === undefined) return null;
  const relaciones = fila.usa.flatMap(({ de, registro, atajo }): RelacionViva[] => {
    const productora = estado.programa[de];
    if (productora === undefined) return [];
    return [
      {
        tipo: 'necesita',
        hacia: productora.id,
        explicacion: `Usa \`${registro}\`, que ${porDonde(atajo)}.`,
      },
    ];
  });
  const culpable = fila.espera === null ? undefined : estado.programa[fila.espera.a];
  const espera =
    fila.espera === null || culpable === undefined
      ? 'No espera a ninguna otra.'
      : `Pierde ${fila.espera.ciclos === 1 ? 'un ciclo' : `${cuantos(fila.espera.ciclos)} ciclos`} esperando a que ${textoDe(culpable)} tenga \`${fila.espera.registro}\`.`;
  return {
    id: linea.id,
    padre: 'programa',
    nombre: textoDe(linea),
    valor: comoEsta(fila, estado.ciclo),
    explicacion: `Está en la línea ${String(indice + 1)}. ${espera}`,
    partes: ETAPAS.map((etapa) => `${linea.id}/${etapa.toLowerCase()}`),
    relaciones,
  };
}

const examinarPrograma = ({ programa, atajos }: Estado): PiezaViva => ({
  id: 'programa',
  padre: null,
  nombre: 'El programa',
  valor: `${String(programa.length)} instrucciones`,
  explicacion: `Entran en el cauce de arriba abajo, una por ciclo si nada las para. Este cauce ${atajos ? 'tiene' : 'no tiene'} atajos.`,
  partes: programa.map(({ id }) => id),
  relaciones: [],
});

const enDecimal = (numero: number): string => numero.toFixed(2).replace('.', ',');

function examinarCuentas({ programa, diagrama: { ciclos, burbujas } }: Estado): PiezaViva {
  const perdidos = burbujas === 1 ? 'Uno es una burbuja' : `${String(burbujas)} son burbujas`;
  const reparto =
    burbujas === 0
      ? 'No hay ninguna burbuja, y cuatro ciclos son lo que tarda'
      : `${perdidos}, y otros cuatro, lo que tarda`;
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Ciclos y CPI',
    valor: `${String(ciclos)} ciclos, CPI ${enDecimal(ciclos / programa.length)}`,
    explicacion: `${String(programa.length)} instrucciones en ${String(ciclos)} ciclos. ${reparto} la primera en llegar a WB. En un programa largo, esos cuatro no se notan.`,
    termino: 'cpi',
    partes: [],
    relaciones: [],
  };
}

function escribirCalculo({ salidas }: Estado, lineas: readonly Linea[]): string {
  const calculo = loQueCalcula(instruccionesDe(lineas));
  return [
    ...salidas.map((registro) => `\`${registro} = ${quedaEn(calculo, registro)}\``),
    ...Object.entries(calculo.memoria).map(([direccion, valor]) => `\`[${direccion}] = ${valor}\``),
  ].join(' y ');
}

/** Con una escritura y dos bases distintas, el orden importa si las dos señalan al mismo sitio. */
function suponeSitiosDistintos({ programa }: Estado): string {
  const instrucciones = instruccionesDe(programa);
  const { bases } = loQueCalcula(instrucciones);
  if (bases.length < 2 || instrucciones.every(({ operacion }) => operacion !== 'sw')) return '';
  const nombres = new Intl.ListFormat('es').format(bases.map((base) => `\`${base === '' ? '0' : base}\``));
  return ` Vale si las direcciones que salen de ${nombres} no son nunca la misma. Un compilador no puede darlo por hecho.`;
}

function examinarResultado(estado: Estado): PiezaViva {
  const explicacion = sigueIgual(estado)
    ? 'Es lo mismo que calculaba el programa del principio. `[a0]` es lo que hay en la memoria en la dirección `a0`.'
    : `Ya no es lo que calculaba el programa del principio, que dejaba ${escribirCalculo(estado, estado.original)}.`;
  return {
    id: 'resultado',
    padre: null,
    nombre: 'Lo que calcula',
    valor: escribirCalculo(estado, estado.programa),
    explicacion: `${explicacion}${suponeSitiosDistintos(estado)}`,
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'programa') return examinarPrograma(estado);
  if (id === 'cuentas') return examinarCuentas(estado);
  if (id === 'resultado') return examinarResultado(estado);
  const [idDeLinea, etapa, ...resto] = id.split('/');
  const indice = estado.programa.findIndex((una) => una.id === idDeLinea);
  if (etapa === undefined) return examinarLinea(estado, indice);
  const linea = estado.programa[indice];
  const fila = estado.diagrama.filas[indice];
  if (linea === undefined || fila === undefined || resto.length > 0) return null;
  return examinarEtapa(linea, fila, etapa);
}

const unaPorEtapa = ({ diagrama: { filas } }: Estado): boolean =>
  filas.every(({ tramos }, indice) => {
    const anterior = filas[indice - 1]?.tramos;
    return anterior === undefined || ETAPAS.every((etapa) => anterior[etapa][1] < tramos[etapa][0]);
  });

const soloEsperaALasCargas = ({ programa, diagrama: { filas } }: Estado): boolean =>
  filas.every(({ espera }) => espera === null || programa[espera.a]?.instruccion.operacion === 'lw');

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-diagrama-de-ciclos',
  iniciar,
  reducir,
  siguiente: ({ ciclo, diagrama }) => (ciclo < diagrama.ciclos ? { tipo: 'avanzar' } : null),
  describir,
  narrar,
  piezas: () => PIEZAS,
  examinar,
  invariantes: [
    { nombre: 'en cada etapa hay como mucho una instrucción', seCumple: unaPorEtapa },
    {
      nombre: 'los ciclos son las instrucciones, cuatro más y las burbujas',
      seCumple: ({ programa, diagrama: { ciclos, burbujas } }) => ciclos === programa.length + 4 + burbujas,
    },
    {
      nombre: 'con atajos, solo se espera a las cargas',
      seCumple: soloEsperaALasCargas,
      exigible: ({ atajos }) => atajos,
    },
  ],
};
