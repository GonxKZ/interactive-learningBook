/** El motor de `ins-predictores-en-carrera`: los mismos saltos, vistos a la vez por cinco predictores. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Narracion, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { CORREDORES, DIRECCION, PREDICTORES, SIN_CORRER, correr, suma } from './predictores.ts';
import type { Guardado, Historia, IdCorredor, Recorrido, Salto, Sitio } from './predictores.ts';

/** Cuántos saltos se miran para decir cómo le va ahora a cada uno. */
export const RECIENTES = 24;

export interface Configuracion {
  /** Se repite desde el principio cuando se acaba. */
  readonly tira: readonly Salto[];
  readonly saltosPorPaso: number;
  /** Cuántos saltos dura la carrera. */
  readonly total: number;
}

export interface Estado extends Configuracion {
  readonly hechos: number;
  readonly recorridos: Readonly<Record<IdCorredor, Recorrido>>;
  /** Los últimos saltos, con quién los falló. */
  readonly recientes: readonly Visto[];
}

export interface Visto extends Salto {
  readonly fallan: readonly IdCorredor[];
}

export type Accion =
  | { readonly tipo: 'correr' }
  /** Le da la vuelta a un salto de la tira. El primero es el 0. */
  | { readonly tipo: 'cambiar'; readonly donde: number };

export type Suceso =
  | { readonly tipo: 'corren'; readonly saltos: readonly Visto[]; readonly piezas: readonly IdPieza[] }
  | {
      readonly tipo: 'cambia';
      readonly donde: number;
      readonly tomado: boolean;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

const letra = (tomado: boolean): string => (tomado ? 'S' : 'N');
const seguidas = (resultados: readonly boolean[]): string => resultados.map(letra).join('');
const enumerar = (cosas: readonly string[]): string =>
  cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1) ?? ''}`;

const faltan = ({ hechos, total }: Estado): number => total - hechos;

/** Los próximos saltos, dando la vuelta a la tira si hace falta. */
const proximos = ({ tira, hechos }: Estado, cuantos: number): readonly Salto[] =>
  Array.from({ length: cuantos }).flatMap((_, i) => tira[(hechos + i) % tira.length] ?? []);

/** Los fallos recientes de un corredor, entre todos los saltos o solo en los de un sitio. */
export function comoLeVa(
  { recientes }: Estado,
  id: IdCorredor,
  sitio?: Sitio,
): { readonly fallos: number; readonly de: number } {
  const suyos = recientes.filter((visto) => sitio === undefined || visto.sitio === sitio);
  return { fallos: suyos.filter(({ fallan }) => fallan.includes(id)).length, de: suyos.length };
}

const COMO_FUNCIONA: Readonly<Record<IdCorredor, string>> = {
  'siempre-si': 'No recuerda nada. Apuesta que todos los saltos se toman.',
  'un-bit': 'Recuerda qué hizo cada salto la última vez y apuesta por lo mismo.',
  'dos-bits': 'Lleva un contador de 0 a 3 por salto. Con 2 o 3 apuesta que sí.',
  gshare:
    'Lleva los mismos contadores de 0 a 3, pero elige cuál mirar mezclando la dirección del salto con los cuatro últimos resultados.',
  perceptron:
    'Guarda un peso por cada uno de los cuatro últimos resultados y otro suelto. Suma y apuesta que sí si sale más de cero.',
};

const LEE_LA_HISTORIA: ReadonlySet<IdCorredor> = new Set(['gshare', 'perceptron']);

const enSuEntrada = (id: IdCorredor, entrada: string): IdPieza => `${id}/${entrada}`;

const examinarTira = ({ tira, hechos, total }: Estado): PiezaViva => ({
  id: 'tira',
  padre: null,
  nombre: 'La tira de saltos',
  valor: `${tira.length > 16 ? `${String(tira.length)} saltos` : seguidas(tira.map(({ tomado }) => tomado))}, van ${String(hechos)} de ${String(total)}`,
  explicacion:
    'Lo que hacen los saltos, en orden. S es que se toma y N que no. Cuando se acaba, vuelve a empezar.',
  partes: [],
  relaciones: [
    {
      tipo: 'alimenta',
      hacia: 'historia',
      explicacion: 'Cada resultado entra en la historia por la derecha.',
    },
  ],
});

const examinarHistoria = ({ recorridos }: Estado): PiezaViva => ({
  id: 'historia',
  padre: null,
  nombre: 'Historia',
  valor: seguidas(recorridos.gshare.historia),
  explicacion:
    'Los cuatro últimos resultados, sean del salto que sean. El más reciente está a la derecha y el siguiente empujará a los demás.',
  termino: 'historia-de-saltos',
  partes: [],
  relaciones: [],
});

function examinarCorredor(estado: Estado, id: IdCorredor): PiezaViva {
  const { fallos, de } = comoLeVa(estado, id);
  // El C es el que se puede aprender. En las tiras de un solo salto no hay ninguno.
  const enC = comoLeVa(estado, id, 'C');
  const total = `falla ${String(fallos)} de los últimos ${String(de)}`;
  return {
    id,
    padre: null,
    nombre: PREDICTORES[id].nombre,
    valor:
      de === 0
        ? 'todavía no ha apostado'
        : enC.de === 0
          ? total
          : `falla ${String(enC.fallos)} de los últimos ${String(enC.de)} saltos C, y entre todos, ${String(fallos)} de ${String(de)}`,
    explicacion: COMO_FUNCIONA[id],
    partes:
      id === 'siempre-si' ? [] : Object.keys(estado.recorridos[id].tabla).map((e) => enSuEntrada(id, e)),
    relaciones: LEE_LA_HISTORIA.has(id)
      ? [{ tipo: 'necesita', hacia: 'historia', explicacion: 'Sin los últimos resultados no puede apostar.' }]
      : [],
  };
}

const quienMira = (entrada: number): Sitio => {
  const sitio = (['C', 'B', 'A'] as const).find((candidato) => entrada >= DIRECCION[candidato]);
  return sitio ?? 'A';
};

function explicarEntrada(id: IdCorredor, entrada: number, guardado: Guardado, historia: Historia): string {
  const sitio = quienMira(entrada);
  if (id === 'un-bit') return `Lo que hizo ${sitio} la última vez. 1 es que se tomó.`;
  if (id === 'dos-bits') return `El contador del salto ${sitio}. Con 2 o 3 se apuesta que sí.`;
  if (id === 'perceptron')
    return `Los pesos del salto ${sitio}. El primero va suelto, y los otros son del resultado más reciente al más antiguo. Con la historia de ahora suman ${String(suma(guardado, historia))}.`;
  const cuando = [8, 4, 2, 1].map((peso) => ((entrada - DIRECCION[sitio]) & peso) !== 0);
  return `El contador del salto ${sitio} para cuando la historia es ${seguidas(cuando)}.`;
}

function examinarEntrada(estado: Estado, id: IdCorredor, texto: string): PiezaViva | null {
  const { tabla, historia } = estado.recorridos[id];
  const entrada = Number(texto);
  const guardado = tabla[entrada];
  if (id === 'siempre-si' || guardado === undefined || String(entrada) !== texto) return null;
  return {
    id: enSuEntrada(id, texto),
    padre: id,
    nombre: `Entrada ${texto}`,
    valor: guardado.join(' '),
    explicacion: explicarEntrada(id, entrada, guardado, historia),
    ...(id === 'dos-bits' || id === 'gshare' ? { termino: 'contador-saturado' } : {}),
    partes: [],
    relaciones: [],
  };
}

const esCorredor = (id: string | undefined): id is IdCorredor =>
  CORREDORES.some((corredor) => corredor === id);

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'tira') return examinarTira(estado);
  if (id === 'historia') return examinarHistoria(estado);
  const [corredor, entrada, ...sobra] = id.split('/');
  if (!esCorredor(corredor) || sobra.length > 0) return null;
  return entrada === undefined
    ? examinarCorredor(estado, corredor)
    : examinarEntrada(estado, corredor, entrada);
}

const PRINCIPALES: readonly IdPieza[] = ['tira', 'historia', ...CORREDORES];
const todas = (estado: Estado): readonly IdPieza[] =>
  PRINCIPALES.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);

const loQueCambia = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function corren(estado: Estado): Transicion<Estado, Suceso> {
  const saltos = proximos(estado, Math.min(estado.saltosPorPaso, faltan(estado)));
  const recorridos = {
    'siempre-si': correr('siempre-si', saltos, estado.recorridos['siempre-si']),
    'un-bit': correr('un-bit', saltos, estado.recorridos['un-bit']),
    'dos-bits': correr('dos-bits', saltos, estado.recorridos['dos-bits']),
    gshare: correr('gshare', saltos, estado.recorridos.gshare),
    perceptron: correr('perceptron', saltos, estado.recorridos.perceptron),
  };
  const vistos = saltos.map((salto, i) => ({
    ...salto,
    fallan: CORREDORES.filter((id) => recorridos[id].aciertos[estado.hechos + i] === false),
  }));
  const ahora: Estado = {
    ...estado,
    hechos: estado.hechos + saltos.length,
    recorridos,
    recientes: [...estado.recientes, ...vistos].slice(-RECIENTES),
  };
  return { estado: ahora, sucesos: [{ tipo: 'corren', saltos: vistos, piezas: loQueCambia(estado, ahora) }] };
}

function cambiar(estado: Estado, donde: number): Transicion<Estado, Suceso> {
  const salto = estado.tira[donde];
  if (salto === undefined)
    return {
      estado,
      sucesos: [{ tipo: 'no-procede', motivo: `La tira tiene ${String(estado.tira.length)} saltos.` }],
    };
  const tomado = !salto.tomado;
  const ahora = { ...estado, tira: estado.tira.with(donde, { ...salto, tomado }) };
  return { estado: ahora, sucesos: [{ tipo: 'cambia', donde, tomado, piezas: loQueCambia(estado, ahora) }] };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'cambiar') return cambiar(estado, accion.donde);
  if (faltan(estado) > 0) return corren(estado);
  return { estado, sucesos: [{ tipo: 'no-procede', motivo: 'La carrera ha terminado.' }] };
}

function contarSalto({ sitio, tomado, fallan }: Visto): string {
  const que = `${sitio} ${tomado ? 'se toma' : 'no se toma'}`;
  if (fallan.length === 0) return `${que} y aciertan todos.`;
  if (fallan.length === CORREDORES.length) return `${que} y fallan todos.`;
  const quienes = enumerar(fallan.map((id) => PREDICTORES[id].enFrase));
  return `${que} y ${fallan.length === 1 ? 'falla' : 'fallan'} ${quienes}.`;
}

/** Cuando un paso pasa muchos saltos, se cuentan los fallos de cada uno en lugar de los saltos. */
function contarMuchos(saltos: readonly Visto[]): string {
  const fallos = CORREDORES.map((id) => {
    const cuantos = saltos.filter(({ fallan }) => fallan.includes(id)).length;
    return `${PREDICTORES[id].nombre}, ${String(cuantos)}`;
  });
  return `Pasan ${String(saltos.length)} saltos. Fallos de cada uno: ${fallos.join('; ')}.`;
}

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'no-procede':
      return { texto: suceso.motivo };
    case 'cambia':
      return {
        texto: `El salto ${String(suceso.donde + 1)} de la tira ahora ${suceso.tomado ? 'se toma' : 'no se toma'}. Los predictores siguen con lo que habían aprendido.`,
        piezas: suceso.piezas,
      };
    case 'corren':
      return {
        texto:
          suceso.saltos.length > 3 ? contarMuchos(suceso.saltos) : suceso.saltos.map(contarSalto).join(' '),
        categoria: 'ilustracion',
        piezas: suceso.piezas,
      };
  }
}

const enSuSitio = (id: IdCorredor, guardado: Guardado): boolean => {
  const maximo = { 'siempre-si': 0, 'un-bit': 1, 'dos-bits': 3, gshare: 3, perceptron: 31 }[id];
  return guardado.every((valor) => valor <= maximo && valor >= (id === 'perceptron' ? -maximo : 0));
};

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-predictores-en-carrera',
  iniciar: (configuracion) => ({
    ...configuracion,
    hechos: 0,
    recorridos: {
      'siempre-si': SIN_CORRER,
      'un-bit': SIN_CORRER,
      'dos-bits': SIN_CORRER,
      gshare: SIN_CORRER,
      perceptron: SIN_CORRER,
    },
    recientes: [],
  }),
  reducir,
  siguiente: (estado) => (faltan(estado) > 0 ? { tipo: 'correr' } : null),
  describir: (accion, estado) => {
    if (accion.tipo === 'cambiar') return `Cambia el salto ${String(accion.donde + 1)} de la tira`;
    return estado.saltosPorPaso === 1 ? 'Pasa un salto' : `Pasan ${String(estado.saltosPorPaso)} saltos`;
  },
  narrar,
  piezas: () => PRINCIPALES,
  examinar,
  invariantes: [
    {
      nombre: 'todos los predictores han visto los mismos saltos',
      seCumple: ({ hechos, recorridos }) =>
        CORREDORES.every((id) => recorridos[id].aciertos.length === hechos),
    },
    {
      nombre: 'los contadores y los pesos no se salen de sus extremos',
      seCumple: ({ recorridos }) =>
        CORREDORES.every((id) =>
          Object.values(recorridos[id].tabla).every((guardado) => enSuSitio(id, guardado)),
        ),
    },
  ],
};
