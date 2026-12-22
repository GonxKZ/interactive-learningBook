/**
 * Un núcleo reducido a lo que hace falta para ver el renombrado: la tabla, los registros físicos, la lista de
 * libres y un multiplicador. Las instrucciones entran en orden, empiezan cuando pueden y se retiran en orden.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Instruccion, Operacion, Valores } from './programas.ts';

/** Cuántas instrucciones entran por ciclo. */
export const ANCHO = 2;

/** Ciclos desde que una instrucción empieza hasta que su resultado se puede usar. */
export const LATENCIA: Readonly<Record<Operacion, number>> = {
  carga: 4,
  multiplica: 3,
  suma: 1,
  pone: 1,
  guarda: 1,
};

export interface Configuracion {
  readonly programa: readonly Instruccion[];
  readonly valores: Valores;
  /** Cuántos registros físicos hay en total. */
  readonly fisicos: number;
  /** Falso: cada nombre tiene un solo registro, siempre el mismo. */
  readonly renombra: boolean;
  /** Falso: el destino se apunta en la tabla antes de buscar los operandos. */
  readonly leeAntes: boolean;
}

export type Fase = 'fuera' | 'espera' | 'en-marcha' | 'hecha' | 'retirada';

export interface EnElNucleo {
  readonly fase: Fase;
  readonly destino: number | null;
  /** El registro que tenía el nombre del destino hasta que entró esta instrucción. */
  readonly sustituye: number | null;
  readonly lee: readonly number[];
  readonly resultado: number;
  /** Ciclo en el que su resultado estará listo. */
  readonly acaba: number | null;
}

export interface RegistroFisico {
  readonly valor: number;
  readonly listo: boolean;
}

export interface Estado {
  readonly programa: readonly Instruccion[];
  readonly valores: Valores;
  readonly renombra: boolean;
  readonly leeAntes: boolean;
  readonly ciclo: number;
  /** Las que han entrado en este ciclo. */
  readonly entradas: number;
  readonly tabla: Readonly<Record<string, number>>;
  readonly libres: readonly number[];
  readonly registros: readonly RegistroFisico[];
  readonly instrucciones: readonly EnElNucleo[];
  /** Lo que han escrito en memoria las que guardan, en el orden del programa. */
  readonly guardado: readonly number[];
  /** Las más multiplicaciones que ha llegado a haber en marcha a la vez. */
  readonly maximo: number;
}

export type Accion = { readonly tipo: 'entrar' } | { readonly tipo: 'ciclo' };

export type Motivo = 'ninguna' | 'ancho' | 'libres';

interface QueCambia {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({
      readonly tipo: 'entra';
      readonly cual: number;
      readonly texto: string;
      readonly nombre: string | null;
      readonly lee: readonly number[];
      readonly destino: number | null;
      readonly sustituye: number | null;
    } & QueCambia)
  | ({
      readonly tipo: 'ciclo';
      readonly ciclo: number;
      readonly acaban: readonly number[];
      readonly retiran: readonly number[];
      readonly sueltan: readonly number[];
      readonly empiezan: readonly number[];
    } & QueCambia)
  | { readonly tipo: 'no-entra'; readonly motivo: Motivo }
  | { readonly tipo: 'nada-que-hacer' };

/** Lo que impide empezar a una instrucción: qué registro, y qué instrucción tiene que hacer algo antes. */
export interface Espera {
  readonly tipo: 'dato' | 'antidependencia' | 'salida' | 'a-si-misma';
  readonly registro: number;
  readonly de: number;
}

const haEmpezado = (fase: Fase): boolean => fase !== 'fuera' && fase !== 'espera';
const haAcabado = (fase: Fase): boolean => fase === 'hecha' || fase === 'retirada';

export const terminado = ({ instrucciones }: Estado): boolean =>
  instrucciones.every(({ fase }) => fase === 'retirada');

export function porQueEspera(estado: Estado, cual: number): readonly Espera[] {
  const yo = estado.instrucciones[cual];
  if (yo?.fase !== 'espera') return [];
  const esperas: Espera[] = [];
  const anteriores = estado.instrucciones.slice(0, cual).map((otra, de) => ({ ...otra, de }));
  for (const registro of new Set(yo.lee)) {
    if (estado.renombra && registro === yo.destino) esperas.push({ tipo: 'a-si-misma', registro, de: cual });
    const autora = anteriores.findLast(({ destino }) => destino === registro);
    if (autora !== undefined && !haAcabado(autora.fase))
      esperas.push({ tipo: 'dato', registro, de: autora.de });
  }
  for (const { destino, lee, fase, de } of anteriores) {
    if (yo.destino === null) break;
    if (lee.includes(yo.destino) && !haEmpezado(fase))
      esperas.push({ tipo: 'antidependencia', registro: yo.destino, de });
    if (destino === yo.destino && !haAcabado(fase))
      esperas.push({ tipo: 'salida', registro: yo.destino, de });
  }
  return esperas;
}

function calcular({ operacion, dato }: Instruccion, operandos: readonly number[]): number {
  switch (operacion) {
    case 'pone':
    case 'carga':
      return dato;
    case 'multiplica':
      return operandos.reduce((producto, valor) => producto * valor, 1);
    case 'suma':
      return operandos.reduce((total, valor) => total + valor, dato);
    case 'guarda':
      return operandos.at(-1) ?? 0;
  }
}

/** Lo que tendría que quedar: el mismo programa hecho de una en una. */
export function enOrden({ programa, valores: iniciales }: Pick<Estado, 'programa' | 'valores'>): {
  readonly valores: Readonly<Record<string, number>>;
  readonly guardado: readonly number[];
} {
  const valores: Record<string, number> = Object.fromEntries(iniciales);
  const guardado: number[] = [];
  for (const instruccion of programa) {
    const resultado = calcular(
      instruccion,
      instruccion.lee.map((nombre) => valores[nombre] ?? 0),
    );
    if (instruccion.destino === null) guardado.push(resultado);
    else valores[instruccion.destino] = resultado;
  }
  return { valores, guardado };
}

const VACIO: RegistroFisico = { valor: 0, listo: false };

function iniciar({ programa, valores, fisicos, renombra, leeAntes }: Configuracion): Estado {
  const total = Math.max(renombra ? fisicos : 0, valores.length);
  return {
    programa,
    valores,
    renombra,
    leeAntes,
    ciclo: 0,
    entradas: 0,
    tabla: Object.fromEntries(valores.map(([nombre], i) => [nombre, i + 1])),
    libres: Array.from({ length: total - valores.length }, (_, i) => valores.length + i + 1),
    registros: Array.from({ length: total }, (_, i) => {
      const inicial = valores[i];
      return inicial === undefined ? VACIO : { valor: inicial[1], listo: true };
    }),
    instrucciones: programa.map(() => ({
      fase: 'fuera',
      destino: null,
      sustituye: null,
      lee: [],
      resultado: 0,
      acaba: null,
    })),
    guardado: [],
    maximo: 0,
  };
}

const proxima = ({ instrucciones }: Estado): number =>
  instrucciones.findIndex(({ fase }) => fase === 'fuera');

function porQueNoEntra(estado: Estado): Motivo | null {
  const instruccion = estado.programa[proxima(estado)];
  if (instruccion === undefined) return 'ninguna';
  if (estado.entradas >= ANCHO) return 'ancho';
  const pideRegistro = estado.renombra && instruccion.destino !== null;
  return pideRegistro && estado.libres.length === 0 ? 'libres' : null;
}

const cambiar = <T>(lista: readonly T[], lugar: number, nuevo: T): readonly T[] =>
  lista.map((viejo, i) => (i === lugar ? nuevo : viejo));

function piezasCambiadas(antes: Estado, ahora: Estado): readonly IdPieza[] {
  return todasLasPiezas(antes).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));
}

function entrar(estado: Estado): Transicion<Estado, Suceso> {
  const motivo = porQueNoEntra(estado);
  const cual = proxima(estado);
  const instruccion = estado.programa[cual];
  if (motivo !== null || instruccion === undefined)
    return { estado, sucesos: [{ tipo: 'no-entra', motivo: motivo ?? 'ninguna' }] };
  const { destino: nombre, texto } = instruccion;
  const viejo = nombre === null ? null : (estado.tabla[nombre] ?? null);
  const nuevo = nombre === null || !estado.renombra ? viejo : (estado.libres[0] ?? null);
  const tabla = nombre === null || nuevo === null ? estado.tabla : { ...estado.tabla, [nombre]: nuevo };
  const deDonde = estado.leeAntes ? estado.tabla : tabla;
  const lee = instruccion.lee.map((leido) => deDonde[leido] ?? 0);
  const sustituye = estado.renombra ? viejo : null;
  const siguiente: Estado = {
    ...estado,
    entradas: estado.entradas + 1,
    tabla,
    libres: estado.libres.filter((libre) => libre !== nuevo),
    registros:
      nuevo === null || !estado.renombra ? estado.registros : cambiar(estado.registros, nuevo - 1, VACIO),
    instrucciones: cambiar(estado.instrucciones, cual, {
      fase: 'espera',
      destino: nuevo,
      sustituye,
      lee,
      resultado: 0,
      acaba: null,
    }),
  };
  const piezas = piezasCambiadas(estado, siguiente);
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'entra', cual, texto, nombre, lee, destino: nuevo, sustituye, piezas }],
  };
}

const lugares = (estado: Estado, cumple: (cada: EnElNucleo, lugar: number) => boolean): readonly number[] =>
  estado.instrucciones.flatMap((cada, lugar) => (cumple(cada, lugar) ? [lugar] : []));

const conFase = (estado: Estado, cuales: readonly number[], fase: Fase): readonly EnElNucleo[] =>
  estado.instrucciones.map((cada, lugar) => (cuales.includes(lugar) ? { ...cada, fase } : cada));

/** Las que llegan a este ciclo dejan su resultado donde les tocaba. */
function acabar(estado: Estado): readonly [Estado, readonly number[]] {
  const acaban = lugares(estado, ({ fase, acaba }) => fase === 'en-marcha' && acaba === estado.ciclo);
  const registros = [...estado.registros];
  for (const lugar of acaban) {
    const { destino = null, resultado = 0 } = estado.instrucciones[lugar] ?? {};
    if (destino !== null) registros[destino - 1] = { valor: resultado, listo: true };
  }
  return [{ ...estado, registros, instrucciones: conFase(estado, acaban, 'hecha') }, acaban];
}

/** Las que han acabado sin ninguna pendiente delante. */
function retirables({ instrucciones }: Estado): readonly number[] {
  const pendiente = instrucciones.findIndex(({ fase }) => !haAcabado(fase));
  const hasta = pendiente === -1 ? instrucciones.length : pendiente;
  return instrucciones.flatMap(({ fase }, lugar) => (fase === 'hecha' && lugar < hasta ? [lugar] : []));
}

/** Al retirarse, cada una suelta el registro que sustituyó. */
function retirar(estado: Estado): readonly [Estado, readonly number[], readonly number[]] {
  const retiran = retirables(estado);
  const sueltan = retiran.flatMap((lugar) => estado.instrucciones[lugar]?.sustituye ?? []);
  const guardado = retiran.flatMap((lugar) =>
    estado.programa[lugar]?.destino === null ? [estado.instrucciones[lugar]?.resultado ?? 0] : [],
  );
  const siguiente = {
    ...estado,
    libres: [...estado.libres, ...sueltan],
    guardado: [...estado.guardado, ...guardado],
    instrucciones: conFase(estado, retiran, 'retirada'),
  };
  return [siguiente, retiran, sueltan];
}

const multiplica = ({ programa }: Estado, lugar: number): boolean =>
  programa[lugar]?.operacion === 'multiplica';

/** Las que pueden empezar en este ciclo, con un solo multiplicador para todas. */
function listas(estado: Estado): readonly number[] {
  const pueden = lugares(
    estado,
    ({ fase }, lugar) => fase === 'espera' && porQueEspera(estado, lugar).length === 0,
  );
  const primera = pueden.find((lugar) => multiplica(estado, lugar));
  return pueden.filter((lugar) => !multiplica(estado, lugar) || lugar === primera);
}

function empezar(estado: Estado): readonly [Estado, readonly number[]] {
  const empiezan = listas(estado);
  const instrucciones = estado.instrucciones.map((cada, lugar): EnElNucleo => {
    const instruccion = estado.programa[lugar];
    if (instruccion === undefined || !empiezan.includes(lugar)) return cada;
    const operandos = cada.lee.map((registro) => estado.registros[registro - 1]?.valor ?? 0);
    return {
      ...cada,
      fase: 'en-marcha',
      resultado: calcular(instruccion, operandos),
      acaba: estado.ciclo + LATENCIA[instruccion.operacion],
    };
  });
  const siguiente = { ...estado, instrucciones };
  const dentro = lugares(siguiente, ({ fase }, lugar) => fase === 'en-marcha' && multiplica(estado, lugar));
  return [{ ...siguiente, maximo: Math.max(estado.maximo, dentro.length) }, empiezan];
}

/** Falso cuando ya no va a cambiar nada por muchos ciclos que pasen: ha acabado o se ha atascado. */
const algoSeMueve = (estado: Estado): boolean =>
  estado.instrucciones.some(({ fase }) => fase === 'en-marcha') ||
  retirables(estado).length > 0 ||
  listas(estado).length > 0 ||
  (estado.entradas > 0 && porQueNoEntra({ ...estado, entradas: 0 }) === null);

function pasarCiclo(estado: Estado): Transicion<Estado, Suceso> {
  if (!algoSeMueve(estado)) return { estado, sucesos: [{ tipo: 'nada-que-hacer' }] };
  const ciclo = estado.ciclo + 1;
  const [retiradas, retiran, sueltan] = retirar({ ...estado, ciclo, entradas: 0 });
  const [conResultados, acaban] = acabar(retiradas);
  const [siguiente, empiezan] = empezar(conResultados);
  const piezas = piezasCambiadas(estado, siguiente);
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'ciclo', ciclo, acaban, retiran, sueltan, empiezan, piezas }],
  };
}

const enLista = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;

const deRegistro = (registro: number): string => `P${registro}`;
const deInstruccion = (lugar: number): string => `la ${lugar + 1}`;
const registrosEn = (registros: readonly number[]): string => enLista(registros.map(deRegistro));
const instruccionesEn = (cuales: readonly number[]): string => enLista(cuales.map(deInstruccion));

const POR_QUE_NO: Readonly<Record<Motivo, string>> = {
  ninguna: 'Ya han entrado todas las instrucciones.',
  ancho: `En este ciclo ya han entrado ${ANCHO}. La siguiente entra en el próximo.`,
  libres:
    'La siguiente necesita un registro y la lista de libres está vacía. Hay que esperar a que se suelte uno.',
};

function narrarEntrada({ cual, texto, nombre, lee, destino, sustituye }: Suceso & { tipo: 'entra' }): string {
  const lectura = lee.length === 0 ? 'No lee ningún registro' : `Lee ${registrosEn(lee)}`;
  const frases = [`Entra la ${cual + 1}, \`${texto}\`.`];
  if (destino === null) frases.push(`${lectura} y no escribe ninguno.`);
  else if (sustituye === null) frases.push(`${lectura} y escribe en ${deRegistro(destino)}, el de siempre.`);
  else
    frases.push(
      `${lectura} y recibe ${deRegistro(destino)}.`,
      `La tabla deja de decir que \`${nombre ?? ''}\` está en ${deRegistro(sustituye)}.`,
    );
  return frases.join(' ');
}

const verbo = (cuales: readonly number[], uno: string, varios: string): string =>
  cuales.length === 1 ? uno : varios;

function narrarCiclo({ ciclo, acaban, retiran, sueltan, empiezan }: Suceso & { tipo: 'ciclo' }): string {
  const frases: string[] = [];
  if (retiran.length > 0) {
    const suelta =
      sueltan.length === 0
        ? ''
        : `, y ${verbo(sueltan, 'queda libre', 'quedan libres')} ${registrosEn(sueltan)}`;
    frases.push(`${verbo(retiran, 'se retira', 'se retiran')} ${instruccionesEn(retiran)}${suelta}`);
  }
  if (acaban.length > 0) frases.push(`${verbo(acaban, 'acaba', 'acaban')} ${instruccionesEn(acaban)}`);
  if (empiezan.length > 0)
    frases.push(`${verbo(empiezan, 'empieza', 'empiezan')} ${instruccionesEn(empiezan)}`);
  return `Ciclo ${ciclo}: ${frases.length === 0 ? 'todas siguen como estaban' : frases.join('; ')}.`;
}

const POR_QUE_ESPERA: Readonly<Record<Espera['tipo'], (espera: Espera) => string>> = {
  dato: ({ registro, de }) =>
    `le falta el valor de ${deRegistro(registro)}, que lo calcula ${deInstruccion(de)}`,
  antidependencia: ({ registro, de }) =>
    `va a escribir en ${deRegistro(registro)} y ${deInstruccion(de)} todavía tiene que leerlo`,
  salida: ({ registro, de }) =>
    `va a escribir en ${deRegistro(registro)} y ${deInstruccion(de)} todavía no ha escrito el suyo`,
  'a-si-misma': ({ registro }) =>
    `le falta el valor de ${deRegistro(registro)}, que tiene que calcular ella misma`,
};

/** Lo que hay que contar: los datos que faltan y, de cada choque de nombres, solo el último que se resuelve. */
function esperasQueCuentan(estado: Estado, lugar: number): readonly Espera[] {
  const esperas = porQueEspera(estado, lugar);
  const datos = esperas.filter(({ tipo }) => tipo === 'dato' || tipo === 'a-si-misma');
  const nombres = (['antidependencia', 'salida'] as const).flatMap(
    (clase) => esperas.findLast(({ tipo }) => tipo === clase) ?? [],
  );
  return [...datos, ...nombres.filter(({ de }) => !datos.some((dato) => dato.de >= de))];
}

const FASES: Readonly<Record<Fase, string>> = {
  fuera: 'sin entrar',
  espera: 'espera',
  'en-marcha': 'en marcha',
  hecha: 'hecha, sin retirar',
  retirada: 'retirada',
};

function comoEsta(estado: Estado, lugar: number, { fase, acaba, destino }: EnElNucleo): string {
  switch (fase) {
    case 'fuera':
      return 'Todavía no ha entrado en el núcleo.';
    case 'espera': {
      const motivos = esperasQueCuentan(estado, lugar).map((espera) => POR_QUE_ESPERA[espera.tipo](espera));
      return motivos.length === 0
        ? 'Tiene todo lo que necesita y le toca empezar.'
        : `No puede empezar porque ${motivos.join(', y además ')}.`;
    }
    case 'en-marcha':
      return `Acaba en el ciclo ${acaba ?? 0}.`;
    case 'hecha':
      return `Su resultado ya se puede usar. Espera a que se retiren las anteriores.`;
    case 'retirada':
      return destino === null ? 'Lo que guardó ya es definitivo.' : 'Lo que escribió ya es definitivo.';
  }
}

const RELACION: Readonly<Record<Espera['tipo'], string>> = {
  dato: 'Necesita el valor que está calculando la otra.',
  antidependencia: 'La otra tiene que leer el registro antes de que esta lo pise.',
  salida: 'La otra tiene que escribir primero, para que quede el valor de esta.',
  'a-si-misma': 'Espera un valor que tiene que producir ella.',
};

function examinarInstruccion(estado: Estado, lugar: number): PiezaViva | null {
  const cada = estado.instrucciones[lugar];
  const instruccion = estado.programa[lugar];
  if (cada === undefined || instruccion === undefined) return null;
  const relaciones = esperasQueCuentan(estado, lugar).map((espera): RelacionViva => ({
    tipo: 'espera',
    hacia: espera.tipo === 'a-si-misma' ? `registros/p${espera.registro}` : `programa/${espera.de + 1}`,
    explicacion: RELACION[espera.tipo],
  }));
  if (cada.fase === 'en-marcha' && cada.destino !== null)
    relaciones.push({
      tipo: 'alimenta',
      hacia: `registros/p${cada.destino}`,
      explicacion: 'Ahí dejará su resultado.',
    });
  return {
    id: `programa/${lugar + 1}`,
    padre: 'programa',
    nombre: `${lugar + 1}: \`${instruccion.texto}\``,
    valor: FASES[cada.fase],
    explicacion: comoEsta(estado, lugar, cada),
    partes: [],
    relaciones,
  };
}

function examinarRegistro(estado: Estado, registro: number): PiezaViva | null {
  const cada = estado.registros[registro - 1];
  if (cada === undefined) return null;
  const libre = estado.libres.includes(registro);
  const nombre = Object.keys(estado.tabla).find((candidato) => estado.tabla[candidato] === registro);
  const actual =
    nombre === undefined
      ? 'Ningún nombre está ya en él, pero no se puede soltar hasta que se retire la instrucción que lo sustituyó.'
      : `Es donde está ahora \`${nombre}\`.`;
  return {
    id: `registros/p${registro}`,
    padre: 'registros',
    nombre: deRegistro(registro),
    valor: libre ? 'libre' : cada.listo ? String(cada.valor) : 'sin llegar',
    explicacion: libre ? 'No lo usa nadie. Será para una instrucción que entre.' : actual,
    termino: 'registro-fisico',
    partes: [],
    relaciones: [],
  };
}

function examinarNombre(estado: Estado, nombre: string): PiezaViva | null {
  const registro = estado.tabla[nombre];
  if (registro === undefined) return null;
  return {
    id: `tabla/${nombre}`,
    padre: 'tabla',
    nombre: `Fila de \`${nombre}\``,
    valor: deRegistro(registro),
    explicacion: `La próxima instrucción que lea \`${nombre}\` tendrá que leer ${deRegistro(registro)}.`,
    termino: 'registro-arquitectonico',
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: `registros/p${registro}`,
        explicacion: 'Ahí está, o estará, su último valor.',
      },
    ],
  };
}

const partesDe = (estado: Estado): Readonly<Record<string, readonly IdPieza[]>> => ({
  programa: estado.programa.map((_, lugar) => `programa/${lugar + 1}`),
  tabla: Object.keys(estado.tabla).map((nombre) => `tabla/${nombre}`),
  registros: estado.registros.map((_, i) => `registros/p${i + 1}`),
});

function todasLasPiezas(estado: Estado): readonly IdPieza[] {
  return ['programa', 'tabla', 'libres', 'registros', ...Object.values(partesDe(estado)).flat()];
}

function examinarGrupo(estado: Estado, id: IdPieza): PiezaViva | null {
  const comun = { id, padre: null, partes: partesDe(estado)[id] ?? [], relaciones: [] };
  switch (id) {
    case 'programa':
      return {
        ...comun,
        nombre: 'Programa',
        valor: `${lugares(estado, ({ fase }) => fase === 'retirada').length} de ${estado.programa.length} retiradas`,
        explicacion:
          'Las instrucciones, en el orden en que están escritas. Entran y se retiran en ese orden.',
      };
    case 'tabla':
      return {
        ...comun,
        nombre: 'Tabla de renombrado',
        valor: `${Object.keys(estado.tabla).length} nombres`,
        explicacion: 'Dice en qué registro físico está ahora cada nombre.',
        termino: 'renombrado-de-registros',
      };
    case 'libres':
      return {
        ...comun,
        nombre: 'Lista de libres',
        valor: estado.libres.length === 0 ? 'vacía' : registrosEn(estado.libres),
        explicacion: 'Los registros físicos que no usa nadie. Se dan por delante y vuelven por detrás.',
      };
    case 'registros':
      return {
        ...comun,
        nombre: 'Registros físicos',
        valor: `${estado.registros.length} en total`,
        explicacion: 'Donde se guardan los valores. Ninguna instrucción del programa puede nombrarlos.',
        termino: 'registro-fisico',
      };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [grupo = '', cual] = id.split('/');
  if (cual === undefined) return examinarGrupo(estado, id);
  switch (grupo) {
    case 'programa':
      return examinarInstruccion(estado, Number(cual) - 1);
    case 'registros':
      return examinarRegistro(estado, Number(cual.slice(1)));
    default:
      return examinarNombre(estado, cual);
  }
}

/** Todos los registros, contados por el sitio en el que constan. */
const dondeConstan = ({ libres, tabla, instrucciones }: Estado): readonly number[] => [
  ...libres,
  ...Object.values(tabla),
  ...instrucciones.flatMap(({ fase, sustituye }) => (fase === 'retirada' ? [] : (sustituye ?? []))),
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-renombrador',
  iniciar,
  reducir: (estado, { tipo }) => (tipo === 'entrar' ? entrar(estado) : pasarCiclo(estado)),
  siguiente: (estado) => {
    if (porQueNoEntra(estado) === null) return { tipo: 'entrar' };
    return algoSeMueve(estado) ? { tipo: 'ciclo' } : null;
  },
  describir: ({ tipo }, estado) => {
    if (tipo === 'ciclo') return `Pasa al ciclo ${estado.ciclo + 1}`;
    const cual = proxima(estado);
    const instruccion = estado.programa[cual];
    return instruccion === undefined
      ? 'No queda ninguna por entrar'
      : `Entra la ${cual + 1}, \`${instruccion.texto}\``;
  },
  reloj: { momento: ({ ciclo }) => ciclo, describir: (ciclo) => `ciclo ${ciclo}` },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'entra':
        return { texto: narrarEntrada(suceso), piezas: suceso.piezas };
      case 'ciclo':
        return { texto: narrarCiclo(suceso), piezas: suceso.piezas };
      case 'no-entra':
        return { texto: POR_QUE_NO[suceso.motivo] };
      case 'nada-que-hacer':
        return { texto: 'No va a cambiar nada más, por muchos ciclos que pasen.' };
    }
  },
  piezas: () => ['programa', 'tabla', 'libres', 'registros'],
  examinar,
  invariantes: [
    {
      nombre: 'cada registro físico consta en un solo sitio: libre, en la tabla o pendiente de soltarse',
      seCumple: (estado) => {
        const constan = dondeConstan(estado);
        return constan.length === estado.registros.length && new Set(constan).size === constan.length;
      },
    },
    {
      nombre: 'las instrucciones se retiran en el orden del programa',
      seCumple: ({ instrucciones }) => {
        const primera = instrucciones.findIndex(({ fase }) => fase !== 'retirada');
        return primera === -1 || instrucciones.slice(primera).every(({ fase }) => fase !== 'retirada');
      },
    },
    {
      nombre: 'al terminar, todo vale lo que valdría haciendo las instrucciones de una en una',
      seCumple: (estado) => {
        const { valores, guardado } = enOrden(estado);
        return (
          Object.entries(estado.tabla).every(
            ([nombre, registro]) => estado.registros[registro - 1]?.valor === valores[nombre],
          ) && JSON.stringify(guardado) === JSON.stringify(estado.guardado)
        );
      },
      exigible: terminado,
    },
  ],
};
