/** Qué es y cuánto vale cada grupo, cada escala y cada valor. */
import type { Cifra } from '../../anatomia/anatomia.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import {
  balanceDe,
  bitsGuardados,
  divididoDe,
  errorRelativoDe,
  escalaDe,
  escritoDe,
  fueraDeRango,
  grupoDe,
  gruposDe,
  guardadoDe,
  haHecho,
  legible,
  llamar,
  mayorDelGrupo,
  porcentaje,
  recuperadoDe,
} from './lectura.ts';
import type { Estado } from './lectura.ts';

type SinId = Omit<PiezaViva, 'id'>;

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

function grupo(estado: Estado, cual: number): SinId | null {
  const lugares = gruposDe(estado)[cual];
  if (lugares === undefined) return null;
  return {
    padre: null,
    nombre: `El grupo ${String(cual + 1)}`,
    valor: lugares.length === 1 ? 'un valor' : `${String(lugares.length)} valores`,
    explicacion: estado.escalar
      ? 'Los valores que comparten escala. El mayor de ellos decide cuánta precisión les queda a los demás.'
      : 'Los valores que irían juntos si hubiera escala. Sin ella, cada uno se guarda por su cuenta.',
    partes: [
      ...(estado.escalar ? [`escala-${String(cual + 1)}`] : []),
      ...lugares.map((lugar) => `valor-${String(lugar + 1)}`),
    ],
    relaciones: [],
  };
}

function escala(estado: Estado, cual: number): SinId | null {
  if (!estado.escalar || gruposDe(estado)[cual] === undefined) return null;
  const lista = haHecho(estado, 'escalas');
  return {
    padre: `grupo-${String(cual + 1)}`,
    nombre: 'La escala',
    valor: lista ? legible(escalaDe(estado, cual)) : 'sin calcular',
    explicacion:
      'El número entre el que se divide todo el grupo para que el mayor llegue justo al límite del formato. Se guarda aparte, porque hace falta para deshacer la cuenta.',
    cifras: lista ? [cifra('El mayor del grupo', legible(mayorDelGrupo(estado, cual)))] : [],
    partes: [],
    relaciones: [
      {
        tipo: 'controla',
        hacia: `grupo-${String(cual + 1)}`,
        explicacion: 'Todos los valores del grupo se dividen entre ella.',
      },
    ],
  };
}

function valor(estado: Estado, lugar: number): SinId | null {
  if (estado.valores[lugar] === undefined) return null;
  const escrito = legible(escritoDe(estado, lugar));
  const comun = {
    padre: `grupo-${String(grupoDe(estado, lugar) + 1)}`,
    nombre: `El valor ${String(lugar + 1)}`,
    partes: [],
    relaciones: [],
  };
  const patron = estado.guardados[lugar];
  if (patron === undefined) {
    return { ...comun, valor: escrito, explicacion: 'Todavía está como se escribió, con todas sus cifras.' };
  }
  const guardado = guardadoDe(estado, lugar);
  const recuperado = recuperadoDe(estado, lugar);
  const error = errorRelativoDe(estado, lugar);
  const enElFormato = guardado === null ? fueraDeRango(estado, lugar) : legible(guardado);
  return {
    ...comun,
    valor: recuperado === null ? enElFormato : legible(recuperado),
    explicacion:
      recuperado === null
        ? 'No cabía en el formato y se ha perdido. Todas las cuentas que lo usen se estropean con él.'
        : 'Lo que lee el programa después de guardarlo. De lo escrito solo queda lo que cabía en los bits.',
    cifras: [
      cifra('Escrito', escrito),
      ...(estado.escalar ? [cifra('Partido por la escala', legible(divididoDe(estado, lugar)))] : []),
      cifra(`En ${llamar(estado)}`, enElFormato),
      cifra('Bits', bitsGuardados(estado, patron)),
      ...(error === null ? [] : [cifra('Error relativo', porcentaje(error))]),
    ],
  };
}

function balance(estado: Estado): SinId | null {
  if (!haHecho(estado, 'comparar')) return null;
  const { fuera, ceros, quedan, peor } = balanceDe(estado);
  const resto = peor === null ? 'sin error en los que quedan' : `hasta un ${porcentaje(peor.error)} de error`;
  return {
    padre: null,
    nombre: 'Lo guardado frente a lo escrito',
    valor: quedan === 0 ? 'no queda ninguno' : resto,
    explicacion:
      'La media escondería a los que se han perdido. Por eso se cuentan aparte los que se han quedado en 0 y los que no han cabido.',
    cifras: [
      cifra('Convertidos en 0', String(ceros)),
      cifra('Fuera del formato', String(fuera)),
      ...(peor === null ? [] : [cifra('Mayor error relativo', porcentaje(peor.error))]),
    ],
    termino: 'error-relativo',
    partes: [],
    relaciones: [],
  };
}

function buscar(estado: Estado, id: string): SinId | null {
  if (id === 'balance') return balance(estado);
  const [, clase, cual] = /^(grupo|escala|valor)-([1-9]\d*)$/u.exec(id) ?? [];
  const lugar = Number(cual) - 1;
  switch (clase) {
    case 'grupo':
      return grupo(estado, lugar);
    case 'escala':
      return escala(estado, lugar);
    case 'valor':
      return valor(estado, lugar);
    case undefined:
    default:
      return null;
  }
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const pieza = buscar(estado, id);
  return pieza === null ? null : { id, ...pieza };
}

export const piezas = (estado: Estado): readonly string[] => [
  ...gruposDe(estado).map((_, cual) => `grupo-${String(cual + 1)}`),
  ...(buscar(estado, 'balance') === null ? [] : ['balance']),
];

/** Las de primer nivel y lo que lleva dentro cada una. */
export const todasLasPiezas = (estado: Estado): readonly string[] =>
  piezas(estado).flatMap((id) => [id, ...(buscar(estado, id)?.partes ?? [])]);
