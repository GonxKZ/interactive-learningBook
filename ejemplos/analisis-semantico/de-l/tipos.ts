// region: tipo
export type Tipo =
  | { clase: 'dato'; nombre: string }
  | { clase: 'estructura'; nombre: string; campos: Map<string, Tipo> }
  | { clase: 'fn'; parametros: Tipo[]; retorno: Tipo }
  | { clase: 'error' }; // el de lo que ya ha dado un error
// endregion

const dato = (nombre: string): Tipo => ({ clase: 'dato', nombre });
export const ENT = dato('Ent');
export const NUM = dato('Num');
export const BOOL = dato('Bool');
export const TEXTO = dato('Texto');
export const NADA = dato('Nada');
export const ERROR: Tipo = { clase: 'error' };
export const DATOS = new Map([
  ['Ent', ENT],
  ['Num', NUM],
  ['Bool', BOOL],
  ['Texto', TEXTO],
  ['Nada', NADA],
]);

export const modo = { perdona: true };

// region: encaja
/** Si donde se espera un tipo puede ir el otro. */
export function encaja(a: Tipo, b: Tipo): boolean {
  if (a.clase === 'error' || b.clase === 'error') return modo.perdona;
  if (a.clase !== 'fn' || b.clase !== 'fn') return a === b;
  return (
    a.parametros.length === b.parametros.length &&
    a.parametros.every((p, i) => encaja(p, b.parametros[i] ?? ERROR)) &&
    encaja(a.retorno, b.retorno)
  );
}
// endregion

export function escribe(tipo: Tipo): string {
  if (tipo.clase === 'error') return '?';
  if (tipo.clase !== 'fn') return tipo.nombre;
  const parametros = tipo.parametros.map(escribe).join(', ');
  const retorno =
    tipo.retorno === NADA ? '' : ` -> ${escribe(tipo.retorno)}`;
  return `fn(${parametros})${retorno}`;
}

export const guardaFunciones = (tipo: Tipo): boolean =>
  tipo.clase === 'fn' ||
  (tipo.clase === 'estructura' &&
    [...tipo.campos.values()].some(guardaFunciones));

export const PARTICULA: Tipo = {
  clase: 'estructura',
  nombre: 'Particula',
  campos: new Map([
    ['id', ENT],
    ['x', NUM],
    ['y', NUM],
    ['vx', NUM],
    ['vy', NUM],
    ['edad', ENT],
  ]),
};

const fn = (retorno: Tipo, ...parametros: Tipo[]): Tipo => ({
  clase: 'fn',
  parametros,
  retorno,
});
/** Lo que ya viene con L y tiene un solo tipo. */
export const DE_L = new Map([
  ['RADIO', NUM],
  ['LADO', NUM],
  ['escribe', fn(NADA, TEXTO)],
  ['raiz', fn(NUM, NUM)],
  ['suelo', fn(NUM, NUM)],
  ['num', fn(NUM, ENT)],
  ['ent', fn(ENT, NUM)],
]);

// region: versiones
/** Las que tienen varias versiones, con lo que pide y da cada una. */
type Version = { nombre: string; pide: Tipo[]; da: Tipo };
export const VERSIONES = new Map<string, Version[]>([
  [
    'texto',
    [
      { nombre: 'texto_e', pide: [ENT], da: TEXTO },
      { nombre: 'texto_n', pide: [NUM], da: TEXTO },
      { nombre: 'texto_b', pide: [BOOL], da: TEXTO },
      { nombre: 'texto_t', pide: [TEXTO], da: TEXTO },
    ],
  ],
  [
    'abs',
    [
      { nombre: 'abs_e', pide: [ENT], da: ENT },
      { nombre: 'abs_n', pide: [NUM], da: NUM },
    ],
  ],
  [
    'min',
    [
      { nombre: 'min_e', pide: [ENT, ENT], da: ENT },
      { nombre: 'min_n', pide: [NUM, NUM], da: NUM },
    ],
  ],
  [
    'max',
    [
      { nombre: 'max_e', pide: [ENT, ENT], da: ENT },
      { nombre: 'max_n', pide: [NUM, NUM], da: NUM },
    ],
  ],
]);
// endregion

// region: operadores
/** Qué admite cada operador a sus dos lados y qué sale de él. */
type Operador = { admite: Tipo[]; sale: Tipo | 'lo mismo' };
const TABLA: [signos: string, admite: Tipo[], sale: Operador['sale']][] = [
  ['+ - * / %', [ENT, NUM], 'lo mismo'],
  ['++', [TEXTO], TEXTO],
  ['== !=', [ENT, NUM, BOOL, TEXTO], BOOL],
  ['< <= > >=', [ENT, NUM], BOOL],
  ['y o', [BOOL], BOOL],
];
// endregion
export const OPERADORES = new Map<string, Operador>(
  TABLA.flatMap(([signos, admite, sale]) =>
    signos.split(' ').map((signo) => [signo, { admite, sale }] as const),
  ),
);
