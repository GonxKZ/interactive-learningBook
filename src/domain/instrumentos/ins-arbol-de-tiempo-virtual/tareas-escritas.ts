/**
 * Las tareas de una escena escritas en papel, una por renglón: letra, su nice y lo que pide cada vez. Detrás puede ir
 * «corre 0,5 y duerme 8», si no quiere el procesador siempre, y «despierta 10», si empieza dormida.
 */
import type { Encargo } from './maquina.ts';
import { literal } from '#dominio/texto/marcado.ts';

export const COMO_MUCHO = 8;

export interface MalEscrito {
  readonly error: string;
}

const conComa = (numero: number): string => String(numero).replace('.', ',').replace('-', '−');

export const escribirTareas = (tareas: readonly Encargo[]): string =>
  tareas
    .map(({ nombre, nice, porcion, ritmo, despierta }) =>
      [
        nombre,
        `nice ${conComa(nice)}`,
        `porción ${conComa(porcion)}`,
        ...(ritmo === undefined ? [] : [`corre ${conComa(ritmo.corre)} y duerme ${conComa(ritmo.duerme)}`]),
        ...(despierta === undefined ? [] : [`despierta ${conComa(despierta)}`]),
      ].join('; '),
    )
    .join('\n');

const LIMITES = {
  nice: { que: 'el nice es un número entero de −20 a 19', minimo: -20, maximo: 19 },
  porcion: { que: 'la porción va de 0,1 a 100 ms', minimo: 0.1, maximo: 100 },
  corre: { que: 'lo que corre va de 0,1 a 100 ms', minimo: 0.1, maximo: 100 },
  duerme: { que: 'lo que duerme va de 0,1 a 1000 ms', minimo: 0.1, maximo: 1000 },
  despierta: { que: 'despierta entre el 0 y el 1000', minimo: 0, maximo: 1000 },
} as const;

/** El número, o `null` si no lo es o se sale. Vale el guion por el signo menos y el punto por la coma. */
function leerNumero(escrito: string, cual: keyof typeof LIMITES): number | null {
  const { minimo, maximo } = LIMITES[cual];
  const limpio = escrito.replace(/^[−–]/u, '-').replace(',', '.');
  if (!(cual === 'nice' ? /^-?\d+$/u : /^\d+(?:\.\d{1,3})?$/u).test(limpio)) return null;
  const numero = Number(limpio);
  return numero >= minimo && numero <= maximo ? numero : null;
}

const CAMPOS = [
  { dice: /^nice\s+(\S+)$/u, lleva: ['nice'] },
  { dice: /^porci[oó]n\s+(\S+)$/u, lleva: ['porcion'] },
  { dice: /^corre\s+(\S+)\s+y\s+duerme\s+(\S+)$/u, lleva: ['corre', 'duerme'] },
  { dice: /^despierta\s+(\S+)$/u, lleva: ['despierta'] },
] as const;

function leerRenglon(renglon: string, cual: number): Encargo | MalEscrito {
  const donde = `En el renglón ${String(cual + 1)}`;
  const [nombre = '', ...campos] = renglon.split(';').map((trozo) => trozo.trim());
  if (!/^\p{Lu}$/u.test(nombre)) return { error: `${donde}, el nombre es una letra mayúscula.` };
  const leidos = new Map<keyof typeof LIMITES, number>();
  for (const campo of campos.filter((uno) => uno !== '')) {
    const suyo = CAMPOS.find(({ dice }) => dice.test(campo));
    if (suyo === undefined)
      return { error: `${donde} no se entiende «${literal(campo)}». Se escribe «A; nice 0; porción 2,8».` };
    const numeros = suyo.dice.exec(campo)?.slice(1) ?? [];
    for (const [lugar, que] of suyo.lleva.entries()) {
      const numero = leerNumero(numeros[lugar] ?? '', que);
      if (numero === null) return { error: `${donde}, ${LIMITES[que].que}.` };
      leidos.set(que, numero);
    }
  }
  const [corre, duerme, despierta] = [leidos.get('corre'), leidos.get('duerme'), leidos.get('despierta')];
  return {
    nombre,
    nice: leidos.get('nice') ?? 0,
    porcion: leidos.get('porcion') ?? 2.8,
    ...(corre === undefined || duerme === undefined ? {} : { ritmo: { corre, duerme } }),
    ...(despierta === undefined ? {} : { despierta }),
  };
}

export function leerTareas(texto: string): readonly Encargo[] | MalEscrito {
  const renglones = texto.split('\n').filter((renglon) => renglon.trim() !== '');
  if (renglones.length === 0) return { error: 'Hace falta al menos una tarea.' };
  if (renglones.length > COMO_MUCHO) return { error: `Caben ${String(COMO_MUCHO)} tareas como mucho.` };
  const tareas: Encargo[] = [];
  for (const [cual, renglon] of renglones.entries()) {
    const leida = leerRenglon(renglon, cual);
    if ('error' in leida) return leida;
    if (tareas.some(({ nombre }) => nombre === leida.nombre))
      return { error: `Hay dos tareas que se llaman ${leida.nombre}.` };
    tareas.push(leida);
  }
  return tareas;
}
