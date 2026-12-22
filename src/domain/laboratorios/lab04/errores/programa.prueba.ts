import { describe, expect, it } from 'vitest';
import {
  VERDAD_INICIAL,
  alcance,
  escribirEnC,
  guardaPunteroEnLaCuenta,
  juzgar,
  perdidos,
} from './programa.ts';
import type { Falta, Instruccion, Verdad } from './programa.ts';

const pide = (variable: string, bytes = 16): Instruccion => ({ tipo: 'pedir', variable, bytes });
const libera = (variable: string): Instruccion => ({ tipo: 'liberar', variable });
const olvida = (variable: string): Instruccion => ({ tipo: 'olvidar', variable });
const lee = (variable: string, desde: number, ancho: 1 | 2 | 4 = 1): Instruccion => ({
  tipo: 'leer',
  variable,
  desde,
  ancho,
});
const escribe = (variable: string, desde: number, ancho: 1 | 2 | 4 = 1, valor = 7): Instruccion => ({
  tipo: 'escribir',
  variable,
  desde,
  ancho,
  valor,
});
const texto = (variable: string, suyo: string): Instruccion => ({ tipo: 'texto', variable, texto: suyo });
const enlaza = (en: string, desde: number, variable: string): Instruccion => ({
  tipo: 'enlazar',
  en,
  desde,
  variable,
});
const ACABA: Instruccion = { tipo: 'terminar' };

function seguir(...programa: readonly Instruccion[]): {
  readonly verdad: Verdad;
  readonly faltas: readonly (Falta | null)[];
} {
  let verdad = VERDAD_INICIAL;
  const faltas = programa.map((instruccion) => {
    const juicio = juzgar(verdad, instruccion);
    ({ verdad } = juicio);
    return juicio.falta;
  });
  return { verdad, faltas };
}
const ultima = (...programa: readonly Instruccion[]): Falta | null =>
  seguir(...programa).faltas.at(-1) ?? null;
const cuentaA = (valor: number): readonly Instruccion[] => [pide('a'), escribe('a', 0, 4, valor)];

describe('lo que hace mal un programa', () => {
  it('usar o liberar un bloque liberado, por la variable que sea', () => {
    const copia: Instruccion = { tipo: 'copiar', de: 'a', a: 'b' };
    expect(ultima(pide('a'), libera('a'), escribe('a', 0))).toBe('uso-tras-liberar');
    expect(ultima(pide('a'), copia, libera('a'), lee('b', 0))).toBe('uso-tras-liberar');
    expect(ultima(pide('a'), copia, libera('a'), libera('b'))).toBe('doble-liberacion');
    expect(ultima(pide('a'), libera('a'))).toBeNull();
  });

  it('un bloque nuevo no arregla el puntero viejo, aunque tenga la misma dirección', () => {
    const copia: Instruccion = { tipo: 'copiar', de: 'a', a: 'b' };
    expect(ultima(pide('a'), copia, libera('a'), pide('a'), escribe('b', 0))).toBe('uso-tras-liberar');
  });

  it('salirse por cualquiera de los dos lados, aunque sea por un byte', () => {
    expect(ultima(pide('a'), escribe('a', 15))).toBeNull();
    expect(ultima(pide('a'), escribe('a', 16))).toBe('fuera-del-bloque');
    expect(ultima(pide('a', 14), escribe('a', 12, 4))).toBe('fuera-del-bloque');
    expect(ultima(pide('a'), escribe('a', -1))).toBe('fuera-del-bloque');
    expect(ultima(pide('a', 8), texto('a', 'estrato'))).toBeNull();
    expect(ultima(pide('a', 8), texto('a', 'estratos'))).toBe('fuera-del-bloque');
    expect(ultima(pide('a'), enlaza('a', 8, 'a'))).toBeNull();
    expect(ultima(pide('a', 12), enlaza('a', 8, 'a'))).toBe('fuera-del-bloque');
  });

  it('decidir con un entero en el que falta algún byte por escribir', () => {
    expect(ultima(pide('a'), lee('a', 0))).toBe('sin-inicializar');
    expect(ultima(pide('a'), escribe('a', 0, 2), lee('a', 0, 4))).toBe('sin-inicializar');
    expect(ultima(pide('a'), escribe('a', 0, 2), lee('a', 0, 2))).toBeNull();
    expect(ultima(pide('a'), escribe('a', 0, 2), lee('a', 2))).toBe('sin-inicializar');
    expect(ultima(pide('a'), texto('a', 'Ana'), lee('a', 3))).toBeNull();
    expect(ultima(pide('a'), texto('a', 'Ana'), lee('a', 4))).toBe('sin-inicializar');
    expect(ultima(pide('a'), enlaza('a', 8, 'a'), lee('a', 12, 4))).toBeNull();
  });

  it('usar un puntero nulo; liberarlo está permitido', () => {
    expect(ultima(pide('a'), olvida('a'), lee('a', 0))).toBe('puntero-nulo');
    expect(ultima(pide('a'), olvida('a'), libera('a'))).toBeNull();
  });

  it('leer mal no cambia nada de lo que hay', () => {
    const { verdad } = seguir(pide('a'));
    for (const mala of [lee('a', 16), lee('a', 0)]) expect(juzgar(verdad, mala).verdad).toBe(verdad);
  });

  it('de una escritura que se sale, lo que cae dentro queda escrito', () => {
    const valores = (...programa: readonly Instruccion[]) => seguir(...programa).verdad.bloques[0]?.valores;
    expect(valores(pide('a', 3), texto('a', 'Anabel'))).toEqual([65, 110, 97]);
    expect(valores(pide('a', 6), escribe('a', 4, 4, 0x0102_0304))).toEqual([null, null, null, null, 4, 3]);
    expect(valores(pide('a', 10), enlaza('a', 8, 'a'))?.map((valor) => valor !== null)).toEqual([
      ...Array.from({ length: 8 }, () => false),
      true,
      true,
    ]);
    expect(valores(pide('a', 2), escribe('a', 2), escribe('a', -1))).toEqual([null, null]);
    expect(ultima(pide('a', 8), texto('a', 'estratos'), lee('a', 7))).toBeNull();
    expect(ultima(pide('a', 14), escribe('a', 12, 4), lee('a', 11))).toBe('sin-inicializar');
  });

  it('un puntero a un bloque liberado ya no se puede ni copiar, aunque la copia se haga', () => {
    const copia: Instruccion = { tipo: 'copiar', de: 'a', a: 'b' };
    const { verdad, faltas } = seguir(pide('a'), libera('a'), copia);
    expect(faltas).toEqual([null, null, 'puntero-caducado']);
    expect(verdad.variables).toEqual({ a: 'a1', b: 'a1' });
    expect(ultima(pide('a'), pide('c'), libera('a'), enlaza('c', 0, 'a'))).toBe('puntero-caducado');
    expect(ultima(pide('a'), pide('c'), libera('a'), enlaza('a', 0, 'c'))).toBe('uso-tras-liberar');
    expect(ultima(pide('a'), pide('c'), libera('a'), enlaza('c', 16, 'a'))).toBe('fuera-del-bloque');
    expect(ultima(pide('a'), pide('b'), libera('a'), pide('a'), copia)).toBeNull();
    expect(ultima(pide('a'), libera('a'), olvida('a'), copia)).toBeNull();
  });
});

describe('las fugas', () => {
  it('son los bloques vivos a los que ya no lleva ninguna variable', () => {
    expect(ultima(pide('a'), ACABA)).toBeNull();
    expect(ultima(pide('a'), olvida('a'), ACABA)).toBe('fuga');
    expect(ultima(pide('a'), pide('a'), ACABA)).toBe('fuga');
    expect(ultima(pide('a'), libera('a'), olvida('a'), ACABA)).toBeNull();
  });

  it('un puntero guardado en un bloque alcanzable también cuenta, hasta que se pisa', () => {
    const cadena = [pide('a'), pide('b'), enlaza('a', 0, 'b'), olvida('b')];
    expect(perdidos(seguir(...cadena).verdad)).toEqual([]);
    expect(perdidos(seguir(...cadena, escribe('a', 7)).verdad)).toEqual(['b2']);
    expect(perdidos(seguir(...cadena, escribe('a', 8)).verdad)).toEqual([]);
    expect(perdidos(seguir(...cadena, texto('a', '')).verdad)).toEqual(['b2']);
    expect(perdidos(seguir(...cadena, enlaza('a', 0, 'a')).verdad)).toEqual(['b2']);
    expect(perdidos(seguir(...cadena, enlaza('a', 8, 'a')).verdad)).toEqual([]);
    expect(perdidos(seguir(...cadena, olvida('a')).verdad)).toEqual(['a1', 'b2']);
    expect(perdidos(seguir(...cadena, libera('a')).verdad)).toEqual(['b2']);
  });

  it('guardar `NULL` no sujeta nada', () => {
    const { verdad } = seguir(pide('a'), pide('b'), olvida('b'), enlaza('a', 0, 'b'));
    expect(verdad.bloques.map(({ punteros }) => punteros)).toEqual([[{ desde: 0, hacia: null }], []]);
    expect(perdidos(verdad)).toEqual(['b2']);
  });

  it('un puntero partido por el final del bloque tampoco, y uno que cae fuera ni se apunta', () => {
    const { verdad } = seguir(pide('a', 12), pide('b'), enlaza('a', 8, 'b'), olvida('b'));
    expect(verdad.bloques[0]?.punteros).toEqual([{ desde: 8, hacia: null }]);
    expect(perdidos(verdad)).toEqual(['b2']);
    for (const desde of [-8, 16]) {
      expect(seguir(pide('a'), enlaza('a', desde, 'a')).verdad.bloques[0]?.punteros).toEqual([]);
    }
  });

  it('dos bloques que se apuntan entre sí se pierden juntos', () => {
    const ciclo = [pide('a'), pide('b'), enlaza('a', 8, 'b'), enlaza('b', 8, 'a')];
    expect(perdidos(seguir(...ciclo, olvida('b')).verdad)).toEqual([]);
    expect(perdidos(seguir(...ciclo, olvida('a'), olvida('b')).verdad)).toEqual(['a1', 'b2']);
  });
});

describe('la cuenta de punteros', () => {
  const vivos = (...programa: readonly Instruccion[]): readonly boolean[] =>
    seguir(...programa).verdad.bloques.map(({ vivo }) => vivo);

  it('libera el bloque al llegar a cero, y no antes', () => {
    expect(vivos(...cuentaA(1), { tipo: 'soltar', variable: 'a' })).toEqual([false]);
    expect(vivos(...cuentaA(2), { tipo: 'soltar', variable: 'a' })).toEqual([true]);
    expect(vivos(...cuentaA(1), { tipo: 'tomar', variable: 'a' }, { tipo: 'soltar', variable: 'a' })).toEqual(
      [true],
    );
  });

  it('pasa de un byte al siguiente', () => {
    const { verdad } = seguir(...cuentaA(255), { tipo: 'tomar', variable: 'a' });
    expect(verdad.bloques[0]?.valores.slice(0, 5)).toEqual([0, 1, 0, 0, null]);
  });

  it('tomar una cuenta que está al máximo la deja a cero, y tampoco libera', () => {
    const { verdad, faltas } = seguir(...cuentaA(2 ** 32 - 1), { tipo: 'tomar', variable: 'a' });
    expect(verdad.bloques[0]).toMatchObject({ vivo: true });
    expect(verdad.bloques[0]?.valores.slice(0, 4)).toEqual([0, 0, 0, 0]);
    expect(faltas.at(-1)).toBeNull();
  });

  it('un puntero en los 4 primeros bytes no es una cuenta, lleve a donde lleve', () => {
    const guarda = (...programa: readonly Instruccion[]) =>
      guardaPunteroEnLaCuenta(seguir(...programa).verdad, 'a');
    expect(guarda(pide('a'), enlaza('a', 0, 'a'))).toBe(true);
    expect(guarda(pide('a'), pide('b'), olvida('b'), enlaza('a', 0, 'b'))).toBe(true);
    expect(guarda(pide('a', 5), enlaza('a', 0, 'a'))).toBe(true);
    expect(guarda(pide('a'), enlaza('a', 8, 'a'))).toBe(false);
    expect(guarda(pide('a'), enlaza('a', 0, 'a'), escribe('a', 0, 4))).toBe(false);
    expect(guarda(pide('a'), enlaza('a', 0, 'a'), olvida('a'))).toBe(false);
  });

  it('soltar una cuenta que ya está a cero da la vuelta y no libera nada', () => {
    const { verdad, faltas } = seguir(...cuentaA(0), { tipo: 'soltar', variable: 'a' });
    expect(verdad.bloques[0]).toMatchObject({ vivo: true });
    expect(verdad.bloques[0]?.valores.slice(0, 4)).toEqual([255, 255, 255, 255]);
    expect(faltas.at(-1)).toBeNull();
  });

  it('tocarla en un bloque liberado o sin escribir es un error', () => {
    expect(ultima(...cuentaA(1), libera('a'), { tipo: 'soltar', variable: 'a' })).toBe('uso-tras-liberar');
    expect(ultima(pide('a'), { tipo: 'tomar', variable: 'a' })).toBe('sin-inicializar');
  });
});

describe('escrito en C', () => {
  it.each<[Instruccion, string]>([
    [pide('a', 24), 'a = malloc(24);'],
    [libera('a'), 'free(a);'],
    [{ tipo: 'copiar', de: 'a', a: 'b' }, 'b = a;'],
    [olvida('a'), 'a = NULL;'],
    [escribe('a', 3), 'a[3] = 7;'],
    [escribe('a', -2, 2), '((uint16_t *)a)[-1] = 7;'],
    [escribe('a', 8, 4), '((uint32_t *)a)[2] = 7;'],
    [lee('a', 5), 'if (a[5]) puts("distinto de cero");'],
    [lee('a', 4, 4), 'if (((uint32_t *)a)[1]) puts("distinto de cero");'],
    [texto('a', 'Ana'), 'strcpy(a, "Ana");'],
    [enlaza('a', 8, 'b'), '((char **)a)[1] = b;'],
    [{ tipo: 'tomar', variable: 'a' }, 'tomar(a);'],
    [{ tipo: 'soltar', variable: 'a' }, 'soltar(a);'],
    [ACABA, 'return 0;'],
  ])('%j', (instruccion, enC) => {
    expect(escribirEnC(instruccion)).toBe(enC);
  });

  it('cada acceso dice qué bytes toca', () => {
    expect(alcance({ tipo: 'texto', variable: 'a', texto: 'Ana' })).toEqual({
      variable: 'a',
      desde: 0,
      bytes: 4,
    });
    expect(alcance({ tipo: 'enlazar', en: 'a', desde: 8, variable: 'b' })).toEqual({
      variable: 'a',
      desde: 8,
      bytes: 8,
    });
  });
});
