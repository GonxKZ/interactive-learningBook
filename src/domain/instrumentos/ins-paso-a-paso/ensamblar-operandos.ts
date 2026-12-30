import { nombreDeRegistro } from '../ins-decodificador/x86-nombres.ts';
import type { Ancho, EnMemoria, EnRegistro } from '../ins-decodificador/x86-tipos.ts';
import { literal } from '#dominio/texto/marcado.ts';

/** Leer los operandos de una línea de ensamblador escrita con la sintaxis de AT&T. */

/** Un sitio de la memoria tal como se escribe. El ancho lo pone después la instrucción. */
export interface MemoriaEscrita extends Omit<EnMemoria, 'ancho' | 'sibDeMas'> {
  /** El desplazamiento puede ser el nombre de una etiqueta. */
  readonly etiqueta: string | null;
}
export type OperandoEscrito =
  | EnRegistro
  | MemoriaEscrita
  | { readonly tipo: 'inmediato'; readonly valor: bigint }
  | { readonly tipo: 'etiqueta'; readonly nombre: string }
  /** Lleva un asterisco: el salto va a la dirección que hay ahí. */
  | { readonly tipo: 'indirecto'; readonly de: EnRegistro | MemoriaEscrita };

export type Leido<Valor> = { readonly valor: Valor } | { readonly error: string };

const REGISTROS: ReadonlyMap<string, EnRegistro> = new Map(
  ([1, 2, 4, 8] as const).flatMap((ancho: Ancho) =>
    Array.from({ length: 16 }, (_, numero) => numero).flatMap((numero) =>
      [false, ...(ancho === 1 && numero >= 4 && numero < 8 ? [true] : [])].map(
        (segundoByte): readonly [string, EnRegistro] => [
          nombreDeRegistro({ numero, ancho, segundoByte }),
          { tipo: 'registro', numero, ancho, segundoByte },
        ],
      ),
    ),
  ),
);

export const registroDe = (nombre: string): EnRegistro | null => REGISTROS.get(nombre) ?? null;

const NUMERO = /^([-+]?)(0x[\da-f]+|\d+)$/iu;
export const ETIQUETA = /^[.\p{L}_][\p{L}\p{N}_.$]*$/u;

export function numeroDe(texto: string): bigint | null {
  const letra = /^'(.)'$/u.exec(texto)?.[1];
  if (letra !== undefined) return BigInt(letra.codePointAt(0) ?? 0);
  const [, signo, cifras] = NUMERO.exec(texto) ?? [];
  if (cifras === undefined) return null;
  return signo === '-' ? -BigInt(cifras) : BigInt(cifras);
}

/** Parte por las comas que no están entre paréntesis ni entre comillas. */
export function partirPorComas(texto: string): readonly string[] {
  const trozos: string[] = [''];
  let dentro = 0;
  let comillas = false;
  for (const letra of texto) {
    if (letra === '"') comillas = !comillas;
    if (!comillas && letra === '(') dentro += 1;
    if (!comillas && letra === ')') dentro -= 1;
    if (letra === ',' && dentro === 0 && !comillas) trozos.push('');
    else trozos.push(`${trozos.pop() ?? ''}${letra}`);
  }
  return trozos.map((trozo) => trozo.trim());
}

const ESCALAS: ReadonlyMap<string, EnMemoria['escala']> = new Map([
  ['1', 1],
  ['2', 2],
  ['4', 4],
  ['8', 8],
]);

/** Un registro de los que valen dentro de los paréntesis: de 64 bits. */
function deDireccion(texto: string): Leido<number | null> {
  if (texto === '') return { valor: null };
  const registro = texto.startsWith('%') ? registroDe(texto.slice(1)) : null;
  if (registro === null) return { error: `«${literal(texto)}» no es ningún registro.` };
  if (registro.ancho !== 8) {
    return {
      error: `Dentro de los paréntesis van registros de 64 bits, y %${nombreDeRegistro(registro)} no lo es.`,
    };
  }
  return { valor: registro.numero };
}

function leerMemoria(texto: string): Leido<MemoriaEscrita> {
  const [, segmento, fuera = '', dentro] = /^(?:%(fs|gs):)?([^()]*)(?:\(([^()]*)\))?$/u.exec(texto) ?? [];
  const desplazamiento = fuera.trim() === '' ? 0n : numeroDe(fuera.trim());
  const etiqueta = desplazamiento === null && ETIQUETA.test(fuera.trim()) ? fuera.trim() : null;
  if (desplazamiento === null && etiqueta === null)
    return { error: `No entiendo el operando «${literal(texto)}».` };
  if (desplazamiento !== null && BigInt.asIntN(32, desplazamiento) !== desplazamiento) {
    return { error: `El desplazamiento ${desplazamiento} no cabe en 32 bits.` };
  }
  const comun = {
    tipo: 'memoria',
    segmento: segmento === 'fs' || segmento === 'gs' ? segmento : null,
    desplazamiento: Number(desplazamiento ?? 0n),
    etiqueta,
  } as const;
  const sola = { ...comun, base: null, indice: null, escala: 1 } as const;
  if (dentro === undefined) return { valor: { ...sola, desdeElPc: false } };
  if (dentro.trim() === '%rip') return { valor: { ...sola, desdeElPc: true } };
  const [base = '', indice = '', escala = '1', ...sobran] = dentro.split(',').map((trozo) => trozo.trim());
  const cuanto = ESCALAS.get(escala);
  if (cuanto === undefined || sobran.length > 0) {
    return { error: `La escala solo puede ser 1, 2, 4 u 8, y ahí pone «${literal(escala)}».` };
  }
  const suBase = deDireccion(base);
  if ('error' in suBase) return suBase;
  const suIndice = deDireccion(indice);
  if ('error' in suIndice) return suIndice;
  if (suIndice.valor === 4) return { error: '%rsp no puede hacer de índice.' };
  return {
    valor: { ...comun, base: suBase.valor, indice: suIndice.valor, escala: cuanto, desdeElPc: false },
  };
}

export function leerOperando(texto: string): Leido<OperandoEscrito> {
  if (texto === '') return { error: 'Falta un operando.' };
  if (texto.startsWith('*')) {
    const leido = leerOperando(texto.slice(1).trim());
    if ('error' in leido) return leido;
    const { valor } = leido;
    if (valor.tipo === 'registro' || valor.tipo === 'memoria')
      return { valor: { tipo: 'indirecto', de: valor } };
    return { error: 'Detrás del asterisco va un registro o un sitio de la memoria.' };
  }
  if (texto.startsWith('$')) {
    const valor = numeroDe(texto.slice(1));
    return valor === null
      ? { error: `«${literal(texto.slice(1))}» no es un número.` }
      : { valor: { tipo: 'inmediato', valor } };
  }
  if (texto.startsWith('%') && !texto.includes(':')) {
    const registro = registroDe(texto.slice(1));
    return registro === null ? { error: `«${literal(texto)}» no es ningún registro.` } : { valor: registro };
  }
  if (ETIQUETA.test(texto)) return { valor: { tipo: 'etiqueta', nombre: texto } };
  return leerMemoria(texto);
}
