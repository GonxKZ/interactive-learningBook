/** Lo que se puede tocar: lo que dice cada máquina, lo que propone, con qué se queda, y el camino de rondas. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { comoAcaba, estaViva, loDecidido, loQueCabe, loQuePropone } from './estado.ts';
import type { Estado } from './estado.ts';
import { caben, MAQUINAS, NOMBRES } from './ronda.ts';
import type { Bit, Maquina, Oye } from './ronda.ts';

export const FILAS = ['dice', 'propone', 'queda'] as const;
export type Fila = (typeof FILAS)[number];
export const idDe = (fila: Fila, maquina: Maquina): IdPieza => `${fila}/${'abc'.charAt(maquina)}`;

export const piezas = (): readonly IdPieza[] => [...FILAS, 'camino'];

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

/** «lo de B», «lo de B y lo de C». */
export const loQueOye = (maquina: Maquina, oye: Oye): string =>
  oye
    .filter((otra) => otra !== maquina)
    .map((otra) => `lo de ${NOMBRES[otra]}`)
    .join(' y ');
/** «0 y 1», «0, 1 y 1». */
export function enumerar(bits: readonly Bit[]): string {
  const ultimo = bits.at(-1) ?? '';
  return bits.length < 2 ? String(ultimo) : `${bits.slice(0, -1).join(', ')} y ${ultimo}`;
}
export const loQueCabeDicho = (bits: readonly Bit[]): string =>
  bits.length === 2 ? 'caben el 0 y el 1' : `solo cabe el ${bits[0] ?? 0}`;

/** Lo que hay en cada sitio: un 0 o un 1, que no propone nada, que todavía no se sabe o que está muerta. */
export function loQueHay(estado: Estado, fila: Fila, maquina: Maquina): Bit | 'nada' | 'espera' | 'muerta' {
  if (!estaViva(estado, maquina)) return 'muerta';
  if (fila === 'dice') return estado.foto.valores[maquina];
  if (fila === 'queda') return comoAcaba(estado, maquina)?.valor ?? 'espera';
  const que = loQuePropone(estado, maquina);
  return que === undefined ? 'espera' : (que ?? 'nada');
}

/** Por qué se queda con ese: hay dos propuestas, una o ninguna. */
export function porCuantas(estado: Estado, maquina: Maquina): 'decide' | 'adopta' | 'desempata' | null {
  const acaba = comoAcaba(estado, maquina);
  if (acaba === undefined) return null;
  if (acaba.decide) return 'decide';
  const alguna = estado.segunda[maquina]?.some((otra) => (loQuePropone(estado, otra) ?? null) !== null);
  return alguna === true ? 'adopta' : 'desempata';
}

const NOMBRE: Readonly<Record<Fila, (quien: string) => string>> = {
  dice: (quien) => `El valor de ${quien}`,
  propone: (quien) => `Lo que propone ${quien}`,
  queda: (quien) => `Con lo que se queda ${quien}`,
};

function valorDe(estado: Estado, fila: Fila, maquina: Maquina): string {
  const hay = loQueHay(estado, fila, maquina);
  if (typeof hay === 'string')
    return { muerta: 'está muerta', espera: 'todavía no se sabe', nada: 'no propone nada' }[hay];
  return fila === 'queda' ? `${porCuantas(estado, maquina) ?? ''} ${hay}` : String(hay);
}

function porQue(estado: Estado, fila: Fila, maquina: Maquina): string {
  if (!estaViva(estado, maquina)) return 'Las demás no lo saben. Solo notan que no les llega nada suyo.';
  if (fila === 'dice')
    return 'Lo dice a las otras dos al empezar la ronda. A cada una le llega a tiempo o no.';
  const oye = fila === 'propone' ? estado.primera[maquina] : estado.segunda[maquina];
  if (oye === null) return 'Está esperando a que se le acabe el plazo, con lo que le llegue.';
  const quien = `Ha oído ${loQueOye(maquina, oye)}`;
  if (fila === 'propone') {
    const oido = oye.map((otra) => estado.foto.valores[otra]);
    return `${quien}. Con el suyo tiene ${enumerar(oido)}, y solo propone lo que ve dos veces.`;
  }
  const propuestas = oye.filter((otra) => (loQuePropone(estado, otra) ?? null) !== null).length;
  if (propuestas === 0)
    return `${quien}, y nadie propone nada. Se queda con el del desempate, que en esta ronda es ${estado.foto.desempate}.`;
  return propuestas === 1
    ? `${quien}. Hay una propuesta, y se la queda sin decidir.`
    : `${quien}. Hay dos propuestas iguales, y con eso decide.`;
}

/** A quién le llega a tiempo lo que dice. */
function leLlega(estado: Estado, fila: Fila, maquina: Maquina): readonly RelacionViva[] {
  if (fila === 'queda' || !estaViva(estado, maquina)) return [];
  const [reparto, hacia] =
    fila === 'dice' ? [estado.primera, 'propone' as const] : [estado.segunda, 'queda' as const];
  return MAQUINAS.filter((otra) => reparto[otra]?.includes(maquina) === true).map((otra) => ({
    tipo: 'alimenta',
    hacia: idDe(hacia, otra),
    explicacion: otra === maquina ? 'Lo suyo lo tiene siempre.' : `${NOMBRES[otra]} lo ha oído a tiempo.`,
  }));
}

function deUna(estado: Estado, fila: Fila, maquina: Maquina): PiezaViva {
  const antes = loDecidido(estado, maquina);
  return {
    id: idDe(fila, maquina),
    padre: fila,
    nombre: NOMBRE[fila](NOMBRES[maquina]),
    valor: valorDe(estado, fila, maquina),
    explicacion: porQue(estado, fila, maquina),
    cifras: antes === null ? [] : [cifra('Ya ha decidido', String(antes))],
    partes: [],
    relaciones: leLlega(estado, fila, maquina),
  };
}

const DE_LA_FILA: Readonly<Record<Fila, { readonly nombre: string; readonly explicacion: string }>> = {
  dice: {
    nombre: 'Al empezar la ronda',
    explicacion: 'Cada máquina manda su valor a las otras dos.',
  },
  propone: {
    nombre: 'A media ronda',
    explicacion:
      'Quien ha visto dos valores iguales lo propone. No pueden salir dos propuestas distintas, porque harían falta cuatro máquinas.',
  },
  queda: {
    nombre: 'Al acabar la ronda',
    explicacion:
      'Con dos propuestas se decide, con una se adopta y sin ninguna se va al valor del desempate.',
  },
};

const deLaFila = (estado: Estado, fila: Fila): PiezaViva => ({
  id: fila,
  padre: null,
  ...DE_LA_FILA[fila],
  valor: MAQUINAS.map((maquina) => `${NOMBRES[maquina]}, ${valorDe(estado, fila, maquina)}`).join('; '),
  cifras: fila === 'queda' ? [cifra('Desempate', String(estado.foto.desempate))] : [],
  partes: MAQUINAS.map((maquina) => idDe(fila, maquina)),
  relaciones: [],
});

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'camino') {
    const cabe = loQueCabe(estado);
    return {
      id,
      padre: null,
      nombre: 'Lo que todavía se puede decidir',
      valor: loQueCabeDicho(cabe),
      explicacion:
        'Se ha recorrido todo lo que puede pasar desde aquí, con cualquier retraso y aunque se muera una. Mientras caben las dos, la configuración es bivalente.',
      cifras: [
        cifra('Ronda', String(estado.numero)),
        cifra(
          'Rondas que han empezado con las dos',
          String([...estado.pasadas, estado].filter(({ foto }) => caben(foto).length === 2).length),
        ),
      ],
      partes: [],
      relaciones: [],
    };
  }
  for (const fila of FILAS) {
    if (id === fila) return deLaFila(estado, fila);
    const suya = MAQUINAS.find((maquina) => idDe(fila, maquina) === id);
    if (suya !== undefined) return deUna(estado, fila, suya);
  }
  return null;
}
