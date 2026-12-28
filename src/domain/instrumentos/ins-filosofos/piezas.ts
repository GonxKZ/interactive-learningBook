/** Las piezas de la mesa: los filósofos, los palillos y quién puede seguir. */
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  aQuienEspera,
  CUANTOS,
  duenoDe,
  elQueLeFalta,
  elSiguiente,
  losSuyos,
  loTiene,
  PLANES,
  puedenSeguir,
  sillasLibres,
  TODOS,
} from './mesa.ts';
import type { Estado } from './motor.ts';

export const deFilosofo = (quien: number): string => `filosofo-${quien}`;
export const dePalillo = (palillo: number): string => `palillo-${palillo}`;

const TODAS = [...TODOS.map(deFilosofo), ...TODOS.map(dePalillo), 'sillas', 'siguen'];
export const piezas = (): readonly string[] => TODAS;

const LISTA = new Intl.ListFormat('es');
const nombrar = (quienes: readonly number[]): string => LISTA.format(quienes.map((quien) => `el ${quien}`));
const veces = (cuantas: number): string => (cuantas === 1 ? 'una vez' : `${cuantas} veces`);

function loQueLleva(estado: Estado, quien: number): string {
  const { van, plan } = estado;
  const suyos = losSuyos(quien, plan).filter((palillo) => loTiene(estado, quien, palillo, plan));
  const [uno, otro] = suyos;
  if (van[quien] === 'piensa') return 'piensa';
  if (uno === undefined) return 'sentado, sin palillos';
  return otro === undefined ? `sentado, con el palillo ${uno}` : 'sentado, con los dos palillos';
}

function porQueEsta(estado: Estado, quien: number): string {
  const { van, plan } = estado;
  if (van[quien] === 'piensa') return 'Mientras piensa no le hace falta nada.';
  const falta = elQueLeFalta(estado, quien, plan);
  if (falta === null) return 'Cuando le toque comerá y dejará los dos en la mesa.';
  const delante = aQuienEspera(estado, quien, plan);
  return delante === null
    ? `Ahora necesita el palillo ${falta}, y puede cogerlo.`
    : `Ahora necesita el palillo ${falta}, y antes va el ${delante}.`;
}

function examinarFilosofo(estado: Estado, quien: number): PiezaViva | null {
  if (quien >= CUANTOS) return null;
  const { comidas, enVano, plan } = estado;
  const [comido, mirado] = [comidas[quien] ?? 0, enVano[quien] ?? 0];
  const delante = aQuienEspera(estado, quien, plan);
  const suyos = TODOS.filter((palillo) => loTiene(estado, quien, palillo, plan));
  const relaciones: readonly RelacionViva[] = [
    ...suyos.map((palillo): RelacionViva => ({
      ...{ tipo: 'posee', hacia: dePalillo(palillo) },
      explicacion: `Tiene en la mano el palillo ${palillo}.`,
    })),
    ...(delante === null
      ? []
      : [
          {
            ...({ tipo: 'espera', hacia: deFilosofo(delante) } as const),
            explicacion: `Necesita el palillo ${String(elQueLeFalta(estado, quien, plan))}, y antes va el ${delante}.`,
          },
        ]),
  ];
  return {
    id: deFilosofo(quien),
    padre: null,
    nombre: `El filósofo ${quien}`,
    valor: [
      loQueLleva(estado, quien),
      ...(comido === 0 ? [] : [`ha comido ${veces(comido)}`]),
      ...(mirado === 0 ? [] : [`ha mirado ${veces(mirado)} en vano`]),
    ].join(', '),
    explicacion: porQueEsta(estado, quien),
    partes: [],
    relaciones,
  };
}

function examinarPalillo(estado: Estado, palillo: number): PiezaViva | null {
  if (palillo >= CUANTOS) return null;
  const { plan } = estado;
  const dueno = duenoDe(estado, palillo, plan);
  const siguiente = elSiguiente(estado, palillo, plan);
  const donde = dueno === null ? 'en la mesa' : `en la mano del ${dueno}`;
  return {
    id: dePalillo(palillo),
    padre: null,
    nombre: `El palillo ${palillo}`,
    valor:
      siguiente === null
        ? donde
        : `${donde}, ${dueno === null ? 'reservado para' : 'y después para'} el ${siguiente}`,
    explicacion: `Está a la izquierda del ${palillo} y a la derecha del ${(palillo + CUANTOS - 1) % CUANTOS}, y solo lo usan ellos dos.`,
    partes: [],
    relaciones: [],
  };
}

function examinarSillas(estado: Estado): PiezaViva {
  const { sillas } = PLANES[estado.plan];
  const libres = sillasLibres(estado, estado.plan);
  return {
    ...{ id: 'sillas', padre: null, nombre: 'Las sillas' },
    valor: libres === 0 ? 'ninguna libre' : `${libres} ${libres === 1 ? 'libre' : 'libres'} de ${sillas}`,
    explicacion:
      sillas < CUANTOS
        ? 'Hay cuatro para cinco. Siempre queda alguien de pie y sin palillos, y las esperas no pueden dar la vuelta a la mesa.'
        : 'Hay una para cada uno.',
    ...{ partes: [], relaciones: [] },
  };
}

/** Los que harían algo si les tocara ahora, que es también lo que se escribe debajo de la mesa. */
export function quienesSiguen(estado: Estado): string {
  const siguen = puedenSeguir(estado, estado.plan);
  return siguen.length === 0 ? 'nadie' : siguen.length === CUANTOS ? 'los cinco' : nombrar(siguen);
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'sillas') return examinarSillas(estado);
  if (id === 'siguen') {
    const cuantos = puedenSeguir(estado, estado.plan).length;
    return {
      ...{ id, padre: null, nombre: 'Quién puede seguir', valor: quienesSiguen(estado) },
      explicacion:
        cuantos === 0
          ? 'Todos esperan a otro, y las esperas dan la vuelta a la mesa.'
          : cuantos === CUANTOS
            ? 'Le toque a quien le toque, podrá hacer algo.'
            : 'Los demás tendrían que esperar si les tocara ahora.',
      ...{ partes: [], relaciones: [] },
    };
  }
  const [, clase, numero] = /^(filosofo|palillo)-(\d)$/u.exec(id) ?? [];
  if (clase === undefined || numero === undefined) return null;
  return clase === 'filosofo'
    ? examinarFilosofo(estado, Number(numero))
    : examinarPalillo(estado, Number(numero));
}
