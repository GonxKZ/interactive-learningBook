/** La tabla de tipos con la que se prueba cuál de dos versiones de una función se elige. */
import { analizar } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import { convertir, elegir } from '#dominio/laboratorios/lab05/comun/conversiones.ts';
import type { Conversion, Operando } from '#dominio/laboratorios/lab05/comun/conversiones.ts';
import { entender } from '#dominio/laboratorios/lab05/comun/significado.ts';
import type { Tipo } from '#dominio/laboratorios/lab05/comun/tipos.ts';

/** Los parámetros que puede tener la función. */
export const PARAMETROS = [
  'int',
  'int &',
  'const int &',
  'int &&',
  'const int &&',
  'long',
  'bool',
  'int *',
  'const int *',
  'const volatile int *',
  'void *',
  'const void *',
  'const volatile void *',
  'int *&',
  'int *const &',
  'const int *&',
  'const int *const &',
  'int *&&',
  'const int *&&',
  'const int *const &&',
  'int **',
  'const int *const *',
  'const int *const *const &',
  'int S::*',
  'const int S::*',
  'const int S::*const &',
  'int (&)[3]',
  'const int (&)[3]',
  'int (&)[]',
  'const int (&)[]',
  'int (*)[3]',
  'int (*)[]',
  'int (&&)[3]',
  'const int (&&)[3]',
  'const int *(&)[3]',
  'int *const (&)[3]',
  'const int *const (&)[3]',
  'void (&)()',
  'void (&)() noexcept',
  'void (&&)()',
  'void (*)()',
  'void (*)() noexcept',
  'S',
  'S &',
  'const S &',
  'S &&',
] as const;

/** Qué se le da: `int &` es un lvalue, y `int`, algo que se puede vaciar. */
export const ARGUMENTOS = [
  'int &',
  'const int &',
  'int',
  'long &',
  'int *&',
  'int *',
  'int *const &',
  'const int *&',
  'int **&',
  'int **',
  'int S::*&',
  'int S::*',
  'int (&)[3]',
  'const int (&)[3]',
  'int (&&)[3]',
  'int *(&)[3]',
  'int (*)[3]',
  'int (&)[]',
  'void (&)()',
  'void (&)() noexcept',
  'S &',
  'const S &',
  'S',
] as const;

export const PAREJAS = PARAMETROS.flatMap((uno, i) =>
  PARAMETROS.slice(i + 1).map((otro) => [uno, otro] as const),
);

const leidos = new Map<string, Tipo>();
for (const texto of [...PARAMETROS, ...ARGUMENTOS]) {
  const { declarados } = entender(analizar(`struct S { int n; }; using Suyo = ${texto};`, 'cpp'));
  const tipo = declarados.at(-1)?.lectura.tipo ?? null;
  if (tipo === null) throw new Error(`No se lee ${texto}`);
  leidos.set(texto, tipo);
}
const tipoDe = (texto: string): Tipo => {
  const tipo = leidos.get(texto);
  if (tipo === undefined) throw new Error(`Falta ${texto} en la tabla`);
  return tipo;
};

function operandoDe(texto: string): Operando {
  const tipo = tipoDe(texto);
  if (tipo.clase !== 'referencia') return { tipo, categoria: 'xvalue', nulo: false };
  return { tipo: tipo.a, categoria: tipo.valor === 'lvalue' ? 'lvalue' : 'xvalue', nulo: false };
}

const llega = (dado: string, parametro: string): Conversion | null =>
  convertir(operandoDe(dado), tipoDe(parametro), () => []);

export const vale = (dado: string, parametro: string): boolean => llega(dado, parametro) !== null;

/** 1 o 2 según cuál se elija, y 0 si no vale ninguna o si empatan. */
export function decidir(dado: string, [uno, otro]: readonly [string, string]): 0 | 1 | 2 {
  const [a, b] = [llega(dado, uno), llega(dado, otro)];
  if (a === null || b === null) return a !== null ? 1 : b !== null ? 2 : 0;
  const eleccion = elegir([[a], [b]]);
  return eleccion.clase === 'una' ? (eleccion.cual === 0 ? 1 : 2) : 0;
}
