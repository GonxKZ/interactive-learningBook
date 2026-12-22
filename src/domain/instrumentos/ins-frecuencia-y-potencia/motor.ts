/** El motor de `ins-frecuencia-y-potencia`: se cambian la frecuencia y los núcleos, y hay un límite de calor. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Narracion, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  FRECUENCIA_MAXIMA,
  MAXIMO_DE_NUCLEOS,
  PASO,
  consumo,
  tensionPara,
  trabajoPorSegundo,
} from './modelo.ts';
import type { Ajuste } from './modelo.ts';

export interface Estado extends Ajuste {
  /** Lo que el disipador puede sacar del chip, en milivatios. */
  readonly limite: number;
}

export type Configuracion = Estado;

export type Accion =
  /** `a` va en MHz. */
  | { readonly tipo: 'cambiar-frecuencia'; readonly a: number }
  | { readonly tipo: 'cambiar-nucleos'; readonly a: number };

export type Suceso =
  | {
      readonly tipo: 'cambio';
      readonly hecho: string;
      readonly ahora: Estado;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

/** De una milésima a la unidad, con los decimales justos: 2200 es «2,2». */
const enUnidades = (milesimas: number, decimales: number): string =>
  String(Number((milesimas / 1000).toFixed(decimales))).replace('.', ',');
const enGHz = (frecuencia: number): string => `${enUnidades(frecuencia, 1)} GHz`;
const enVoltios = (tension: number): string => `${enUnidades(tension, 2)} V`;
const enVatios = (potencia: number): string => `${enUnidades(potencia, 1)} W`;

const cuantosNucleos = (nucleos: number): string =>
  nucleos === 1 ? 'un núcleo' : `${String(nucleos)} núcleos`;

const sePuedenPoner = (nucleos: number): boolean =>
  Number.isInteger(nucleos) && nucleos >= 1 && nucleos <= MAXIMO_DE_NUCLEOS;
const sePuedePoner = (frecuencia: number): boolean =>
  frecuencia % PASO === 0 && frecuencia >= PASO && frecuencia <= FRECUENCIA_MAXIMA;

const cabe = (estado: Estado): boolean => consumo(estado).total <= estado.limite;

/** La frecuencia a la que lo pondría el propio procesador: sube mientras quepa y baja si se ha pasado. */
function siguienteFrecuencia(estado: Estado): number | null {
  if (!cabe(estado)) return estado.frecuencia > PASO ? estado.frecuencia - PASO : null;
  const mayor = estado.frecuencia + PASO;
  return mayor <= FRECUENCIA_MAXIMA && cabe({ ...estado, frecuencia: mayor }) ? mayor : null;
}

const examinarNucleos = ({ nucleos, frecuencia }: Estado): PiezaViva => ({
  id: 'nucleos',
  padre: null,
  nombre: 'Núcleos y frecuencia',
  valor: `${cuantosNucleos(nucleos)} a ${enGHz(frecuencia)}`,
  explicacion:
    nucleos === 1
      ? 'Termina una instrucción en cada ciclo. Para hacer más trabajo solo le queda ir más deprisa.'
      : 'Cada uno termina una instrucción por ciclo, y todos van a la misma frecuencia.',
  termino: 'nucleo-de-procesador',
  partes: [],
  relaciones: [
    { tipo: 'necesita', hacia: 'tension', explicacion: 'Con más tensión, los transistores conmutan antes.' },
    {
      tipo: 'alimenta',
      hacia: 'trabajo',
      explicacion: 'Cada ciclo de cada núcleo es una instrucción terminada.',
    },
  ],
});

const examinarTension = ({ frecuencia }: Estado): PiezaViva => ({
  id: 'tension',
  padre: null,
  nombre: 'Tensión',
  valor: enVoltios(tensionPara(frecuencia)),
  explicacion:
    tensionPara(frecuencia) === tensionPara(0)
      ? 'Es la más baja con la que funcionan los transistores de este chip. Ir más despacio ya no deja bajarla.'
      : 'Es la que hace falta para esta frecuencia. En el gasto cuenta dos veces, porque va al cuadrado.',
  partes: [],
  relaciones: [{ tipo: 'controla', hacia: 'potencia', explicacion: 'El gasto crece con su cuadrado.' }],
});

const examinarPotencia = (estado: Estado): PiezaViva => ({
  id: 'potencia',
  padre: null,
  nombre: 'Potencia',
  valor: `${enVatios(consumo(estado).total)} de ${enVatios(estado.limite)}`,
  explicacion: cabe(estado)
    ? 'Cabe en lo que el disipador puede sacar del chip.'
    : 'Es más calor del que el disipador puede sacar. Un procesador de verdad baja la frecuencia él solo antes de quemarse.',
  partes: ['potencia/trabajando', 'potencia/fuga'],
  relaciones: [],
});

const examinarTrabajando = (estado: Estado): PiezaViva => ({
  id: 'potencia/trabajando',
  padre: 'potencia',
  nombre: 'Lo que gasta trabajando',
  valor: enVatios(consumo(estado).trabajando),
  explicacion: 'Sale de cargar y descargar los cables en cada ciclo. Es C·V²·f por cada núcleo.',
  partes: [],
  relaciones: [],
});

const examinarFuga = (estado: Estado): PiezaViva => ({
  id: 'potencia/fuga',
  padre: 'potencia',
  nombre: 'Lo que se escapa',
  valor: enVatios(consumo(estado).fuga),
  explicacion: 'Pasa por los transistores apagados. Cada núcleo la paga aunque vaya muy despacio.',
  partes: [],
  relaciones: [],
});

const examinarTrabajo = (estado: Estado): PiezaViva => ({
  id: 'trabajo',
  padre: null,
  nombre: 'Instrucciones terminadas',
  valor: `${enUnidades(trabajoPorSegundo(estado), 1)} miles de millones por segundo`,
  explicacion:
    estado.nucleos === 1
      ? 'Con un CPI de 1, es la frecuencia.'
      : 'Es lo que suman todos los núcleos si el trabajo se puede repartir entre ellos sin perder nada.',
  termino: 'caudal',
  partes: [],
  relaciones: [],
});

const PIEZAS: ReadonlyMap<IdPieza, (estado: Estado) => PiezaViva> = new Map([
  ['nucleos', examinarNucleos],
  ['tension', examinarTension],
  ['potencia', examinarPotencia],
  ['potencia/trabajando', examinarTrabajando],
  ['potencia/fuga', examinarFuga],
  ['trabajo', examinarTrabajo],
]);

const examinar = (estado: Estado, id: IdPieza): PiezaViva | null => PIEZAS.get(id)?.(estado) ?? null;

const noProcede = (estado: Estado, motivo: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

function cambiar(estado: Estado, ahora: Estado, hecho: string): Transicion<Estado, Suceso> {
  const piezas = [...PIEZAS.keys()].filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id)));
  return { estado: ahora, sucesos: [{ tipo: 'cambio', hecho, ahora, piezas }] };
}

function reducir(estado: Estado, { tipo, a }: Accion): Transicion<Estado, Suceso> {
  if (tipo === 'cambiar-nucleos') {
    if (!sePuedenPoner(a))
      return noProcede(estado, `Se puede poner de 1 a ${String(MAXIMO_DE_NUCLEOS)} núcleos.`);
    if (a === estado.nucleos) return noProcede(estado, `Ya tiene ${cuantosNucleos(a)}.`);
    const hecho = `Ahora hay ${cuantosNucleos(a)} a ${enGHz(estado.frecuencia)}.`;
    return cambiar(estado, { ...estado, nucleos: a }, hecho);
  }
  if (!sePuedePoner(a)) {
    const paso = enUnidades(PASO, 1);
    return noProcede(
      estado,
      `La frecuencia va de ${paso} en ${paso} GHz, hasta ${enUnidades(FRECUENCIA_MAXIMA, 1)}.`,
    );
  }
  if (a === estado.frecuencia) return noProcede(estado, `Ya va a ${enGHz(a)}.`);
  const hecho = `${a > estado.frecuencia ? 'Sube' : 'Baja'} a ${enGHz(a)}.`;
  return cambiar(estado, { ...estado, frecuencia: a }, hecho);
}

function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'no-procede') return { texto: suceso.motivo };
  const { hecho, ahora, piezas } = suceso;
  const { total } = consumo(ahora);
  const gasto = cabe(ahora)
    ? `gasta ${enVatios(total)} de ${enVatios(ahora.limite)}`
    : `gasta ${enVatios(total)}, que son ${enVatios(total - ahora.limite)} más de los que puede soltar`;
  return {
    texto: `${hecho} Hacen falta ${enVoltios(tensionPara(ahora.frecuencia))} y ${gasto}.`,
    categoria: 'ilustracion',
    piezas,
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-frecuencia-y-potencia',
  iniciar: (configuracion) => configuracion,
  reducir,
  siguiente: (estado) => {
    const a = siguienteFrecuencia(estado);
    return a === null ? null : { tipo: 'cambiar-frecuencia', a };
  },
  describir: ({ tipo, a }) =>
    tipo === 'cambiar-frecuencia' ? `Pone la frecuencia en ${enGHz(a)}` : `Pone ${cuantosNucleos(a)}`,
  narrar,
  piezas: () => [...PIEZAS.keys()].filter((id) => !id.includes('/')),
  examinar,
  invariantes: [
    {
      nombre: 'los núcleos y la frecuencia son de los que se pueden poner',
      seCumple: ({ nucleos, frecuencia }) => sePuedenPoner(nucleos) && sePuedePoner(frecuencia),
    },
  ],
};
