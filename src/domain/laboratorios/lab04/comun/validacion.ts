/**
 * Qué declaraciones sabe representar este modelo y, de las que no, por qué.
 *
 * Son las reglas de C23 y de C++ que afectan a la disposición, más los límites de la mesa: una regla
 * de 512 bytes con hasta 12 miembros. Todo lo que pasa este filtro lo compila GCC y lo compila Clang,
 * y el contraste de `pruebas/lab04/struct` comprueba que los dos lo colocan igual que el modelo.
 */
import type { Agregado, Lenguaje, Miembro } from './declaracion.ts';
import { disponer, disponerTipos, formaDeMiembro, formaDeTipo } from './disposicion.ts';
import type { Colocacion, Contexto, Disposicion } from './disposicion.ts';
import { conDosDecimales } from './textos.ts';
import { escalar } from './tipos.ts';

export const MAXIMO_DE_MIEMBROS = 12;
export const MAXIMO_DE_ELEMENTOS = 64;
export const MAXIMA_ALINEACION = 64;
export const MAXIMO_DE_BYTES = 512;

const NOMBRE_DE_MIEMBRO = /^[a-z][a-z0-9]{0,15}(?:_[a-z0-9]{1,15}){0,3}$/u;
const NOMBRE_DE_TIPO = /^[A-Z][A-Za-z0-9]{0,23}$/u;

/** Los agregados que se pueden usar, ya dispuestos, y el lenguaje en que se escribe. */
export interface Declaraciones extends Contexto {
  readonly tipos: readonly Agregado[];
}

export function declaraciones(tipos: readonly Agregado[], lenguaje: Lenguaje): Declaraciones {
  return { lenguaje, tipos, entorno: disponerTipos(tipos, lenguaje) };
}

/** Por qué un tipo solo existe en C++. */
export type RazonDeCpp = 'sin-nombre' | 'bases' | 'solapables' | 'dentro';

export type Problema =
  | { readonly clase: 'miembros-de-mas'; readonly limite: number }
  | { readonly clase: 'nombre-no-valido' | 'nombre-repetido'; readonly nombre: string }
  | { readonly clase: 'tipo-desconocido'; readonly nombre: string; readonly tipo: string }
  | { readonly clase: 'tipo-de-cpp'; readonly tipo: string; readonly razon: RazonDeCpp }
  | { readonly clase: 'campo-no-entero'; readonly tipo: string }
  | { readonly clase: 'ancho-no-valido'; readonly tipo: string; readonly maximo: number }
  | {
      readonly clase:
        | 'ancho-cero-con-nombre'
        | 'sin-nombre-sin-bits'
        | 'campo-con-extras'
        | 'flexible-en-cpp'
        | 'flexible-en-union'
        | 'flexible-no-ultimo'
        | 'flexible-solo'
        | 'flexible-con-extras'
        | 'solapable-en-c'
        | 'solapable-en-union';
      readonly nombre: string;
    }
  | { readonly clase: 'solapable-no-clase'; readonly nombre: string }
  | { readonly clase: 'cuantos-no-valido'; readonly limite: number }
  | { readonly clase: 'alineacion-no-valida'; readonly bytes: number; readonly limite: number }
  | {
      readonly clase: 'alineacion-menor';
      readonly nombre: string;
      readonly tipo: string;
      readonly bytes: number;
      readonly natural: number;
    }
  | { readonly clase: 'alineacion-menor-struct'; readonly bytes: number; readonly natural: number }
  | { readonly clase: 'bases-en-c' | 'bases-en-union' | 'empaquetado-cpp' }
  | { readonly clase: 'base-desconocida' | 'base-repetida' | 'base-union'; readonly base: string }
  | { readonly clase: 'base-ambigua'; readonly base: string; readonly dentroDe: string }
  | { readonly clase: 'relleno-discutido'; readonly tipo: string }
  | { readonly clase: 'vacio-tras-bits-discutido'; readonly nombre: string }
  | { readonly clase: 'bits-tras-vacio-discutido'; readonly nombre: string; readonly vacio: string }
  | { readonly clase: 'vacio-alineado-discutido'; readonly nombre: string; readonly bytes: number }
  | { readonly clase: 'sin-miembros-con-nombre'; readonly de: 'struct' | 'union' }
  | { readonly clase: 'demasiado-grande'; readonly bytes: number; readonly limite: number }
  | { readonly clase: 'nombre-de-tipo-no-valido' | 'tipo-repetido'; readonly tipo: string };

const esPotenciaDeDos = (valor: number): boolean => valor >= 1 && Number.isInteger(Math.log2(valor));

/** Por qué un agregado solo puede usarse en C++, o `null` si también existe en C. */
export function razonDeCpp(tipo: string, tipos: readonly Agregado[]): RazonDeCpp | null {
  const agregado = tipos.find(({ nombre }) => nombre === tipo);
  if (agregado === undefined) return null;
  if ((agregado.bases ?? []).length > 0) return 'bases';
  if (agregado.miembros.some(({ solapable }) => solapable === true)) return 'solapables';
  if (agregado.miembros.every(({ anonimo }) => anonimo === true)) return 'sin-nombre';
  return agregado.miembros.some(({ tipo: suyo }) => razonDeCpp(suyo, tipos) !== null) ? 'dentro' : null;
}

/** Todas las bases de una clase, directas o no. */
function basesDe(tipo: string, tipos: readonly Agregado[]): readonly string[] {
  const directas = tipos.find(({ nombre }) => nombre === tipo)?.bases ?? [];
  return [...directas, ...directas.flatMap((base) => basesDe(base, tipos))];
}

function problemasDeCampo(miembro: Miembro, bits: number): Problema[] {
  const tipo = escalar(miembro.tipo);
  if (tipo === null || tipo.anchoMaximo === 0) return [{ clase: 'campo-no-entero', tipo: miembro.tipo }];
  const problemas: Problema[] = [];
  if (!Number.isInteger(bits) || bits < 0 || bits > tipo.anchoMaximo) {
    problemas.push({ clase: 'ancho-no-valido', tipo: tipo.nombre, maximo: tipo.anchoMaximo });
  } else if (bits === 0 && miembro.anonimo !== true) {
    problemas.push({ clase: 'ancho-cero-con-nombre', nombre: miembro.nombre });
  }
  const { cuantos, flexible, alinear, solapable } = miembro;
  if (cuantos !== undefined || flexible === true || alinear !== undefined || solapable === true) {
    problemas.push({ clase: 'campo-con-extras', nombre: miembro.nombre });
  }
  return problemas;
}

function problemasDeFlexible(
  miembro: Miembro,
  posicion: number,
  agregado: Agregado,
  lenguaje: Lenguaje,
): Problema[] {
  const { nombre } = miembro;
  if (lenguaje === 'c++') return [{ clase: 'flexible-en-cpp', nombre }];
  if (agregado.clase === 'union') return [{ clase: 'flexible-en-union', nombre }];
  if (posicion !== agregado.miembros.length - 1) return [{ clase: 'flexible-no-ultimo', nombre }];
  if (!agregado.miembros.some((otro, suya) => suya !== posicion && otro.anonimo !== true)) {
    return [{ clase: 'flexible-solo', nombre }];
  }
  const { cuantos, alinear, solapable } = miembro;
  return cuantos !== undefined || alinear !== undefined || solapable === true
    ? [{ clase: 'flexible-con-extras', nombre }]
    : [];
}

function problemasDeMiembro(
  miembro: Miembro,
  posicion: number,
  agregado: Agregado,
  contexto: Declaraciones,
): Problema[] {
  const { nombre, tipo } = miembro;
  const problemas: Problema[] = [];
  if (!NOMBRE_DE_MIEMBRO.test(nombre)) problemas.push({ clase: 'nombre-no-valido', nombre });
  else if (agregado.miembros.findIndex((otro) => otro.nombre === nombre) !== posicion) {
    problemas.push({ clase: 'nombre-repetido', nombre });
  }
  if (miembro.anonimo === true && miembro.bits === undefined)
    problemas.push({ clase: 'sin-nombre-sin-bits', nombre });
  const forma = formaDeMiembro({ nombre, tipo }, contexto);
  if (forma === null) return [...problemas, { clase: 'tipo-desconocido', nombre, tipo }];
  const razon = contexto.lenguaje === 'c' ? razonDeCpp(tipo, contexto.tipos) : null;
  if (razon !== null) problemas.push({ clase: 'tipo-de-cpp', tipo, razon });
  if (miembro.bits !== undefined) return [...problemas, ...problemasDeCampo(miembro, miembro.bits)];
  if (miembro.flexible === true)
    problemas.push(...problemasDeFlexible(miembro, posicion, agregado, contexto.lenguaje));
  const { cuantos, alinear } = miembro;
  if (cuantos !== undefined && (!Number.isInteger(cuantos) || cuantos < 1 || cuantos > MAXIMO_DE_ELEMENTOS)) {
    problemas.push({ clase: 'cuantos-no-valido', limite: MAXIMO_DE_ELEMENTOS });
  }
  if (alinear !== undefined) {
    if (!esPotenciaDeDos(alinear) || alinear > MAXIMA_ALINEACION) {
      problemas.push({ clase: 'alineacion-no-valida', bytes: alinear, limite: MAXIMA_ALINEACION });
    } else if (alinear < forma.alineacion) {
      problemas.push({ clase: 'alineacion-menor', nombre, tipo, bytes: alinear, natural: forma.alineacion });
    }
  }
  if (miembro.solapable === true) {
    if (contexto.lenguaje === 'c') problemas.push({ clase: 'solapable-en-c', nombre });
    else if (agregado.clase === 'union') problemas.push({ clase: 'solapable-en-union', nombre });
    else if (escalar(tipo) !== null || cuantos !== undefined)
      problemas.push({ clase: 'solapable-no-clase', nombre });
    else if (forma.discutida) problemas.push({ clase: 'relleno-discutido', tipo });
  }
  return problemas;
}

function problemasDeBases(agregado: Agregado, contexto: Declaraciones): Problema[] {
  const bases = agregado.bases ?? [];
  if (bases.length === 0) return [];
  if (contexto.lenguaje === 'c') return [{ clase: 'bases-en-c' }];
  if (agregado.clase === 'union') return [{ clase: 'bases-en-union' }];
  return bases.flatMap((base, posicion): Problema[] => {
    const suyo = contexto.tipos.find(({ nombre }) => nombre === base);
    if (suyo === undefined) return [{ clase: 'base-desconocida', base }];
    if (suyo.clase === 'union') return [{ clase: 'base-union', base }];
    if (bases.indexOf(base) !== posicion) return [{ clase: 'base-repetida', base }];
    const dentroDe = bases.find((otra) => basesDe(otra, contexto.tipos).includes(base));
    if (dentroDe !== undefined) return [{ clase: 'base-ambigua', base, dentroDe }];
    return formaDeTipo(base, contexto)?.discutida === true
      ? [{ clase: 'relleno-discutido', tipo: base }]
      : [];
  });
}

/**
 * Un campo de bits justo detrás de un miembro vacío puesto a medio byte. El vacío no gasta sitio, y GCC
 * sigue en el bit por el que iba; Clang pasa al byte siguiente.
 */
function bitsTrasVacio({ colocados }: Disposicion): readonly [Colocacion, Colocacion] | null {
  for (const [lugar, campo] of colocados.entries()) {
    const anterior = colocados[lugar - 1];
    if (campo.unidad === 0 || campo.bits === 0 || anterior === undefined) continue;
    if (anterior.unidad === 0 && anterior.bits === 0 && anterior.antes % 8 !== 0) return [anterior, campo];
  }
  return null;
}

/** Lo que impide representar un agregado, en el orden en que se encuentra. Vacío si se puede. */
export function problemasDe(agregado: Agregado, contexto: Declaraciones): readonly Problema[] {
  const { miembros, clase } = agregado;
  const problemas: Problema[] = [];
  if (miembros.length > MAXIMO_DE_MIEMBROS)
    problemas.push({ clase: 'miembros-de-mas', limite: MAXIMO_DE_MIEMBROS });
  problemas.push(...problemasDeBases(agregado, contexto));
  miembros.forEach((miembro, posicion) =>
    problemas.push(...problemasDeMiembro(miembro, posicion, agregado, contexto)),
  );
  const { alinear } = agregado;
  if (alinear !== undefined && (!esPotenciaDeDos(alinear) || alinear > MAXIMA_ALINEACION)) {
    problemas.push({ clase: 'alineacion-no-valida', bytes: alinear, limite: MAXIMA_ALINEACION });
  }
  if (
    agregado.empaquetado === true &&
    contexto.lenguaje === 'c++' &&
    ((agregado.bases ?? []).length > 0 ||
      miembros.some((miembro) => {
        const forma = formaDeMiembro(miembro, contexto);
        return miembro.solapable === true || forma?.pod === false || forma?.conSolapables === true;
      }))
  ) {
    problemas.push({ clase: 'empaquetado-cpp' });
  }
  const conNombre = miembros.some(({ anonimo }) => anonimo !== true);
  if (!conNombre && (clase === 'union' || contexto.lenguaje === 'c')) {
    problemas.push({ clase: 'sin-miembros-con-nombre', de: clase });
  }
  if (problemas.length > 0) return problemas;
  if (alinear !== undefined) {
    const { alineacion: natural } = disponer({ ...agregado, alinear: 1 }, contexto);
    if (alinear < natural) return [{ clase: 'alineacion-menor-struct', bytes: alinear, natural }];
  }
  const disposicion = disponer(agregado, contexto);
  const choqueTrasBits = disposicion.colocados.find(
    ({ motivo, bits, antes }) => motivo === 'choque' && bits === 0 && antes % 8 !== 0,
  );
  if (choqueTrasBits !== undefined) {
    return [{ clase: 'vacio-tras-bits-discutido', nombre: choqueTrasBits.componente }];
  }
  const conAlignas = disposicion.colocados.find(
    ({ motivo, bits, alineacion, delTipo }) => motivo === 'choque' && bits === 0 && alineacion > delTipo,
  );
  if (conAlignas !== undefined) {
    const { componente: nombre, alineacion: bytes } = conAlignas;
    return [{ clase: 'vacio-alineado-discutido', nombre, bytes }];
  }
  const [vacio, trasVacio] = bitsTrasVacio(disposicion) ?? [];
  if (vacio !== undefined && trasVacio !== undefined) {
    return [{ clase: 'bits-tras-vacio-discutido', nombre: trasVacio.componente, vacio: vacio.componente }];
  }
  return disposicion.bytes > MAXIMO_DE_BYTES
    ? [{ clase: 'demasiado-grande', bytes: disposicion.bytes, limite: MAXIMO_DE_BYTES }]
    : [];
}

/**
 * Los tipos que se definen antes que la struct principal, cada uno con los anteriores a mano. Se para
 * en el primero que falla: los que vienen detrás podrían usarlo.
 */
export function problemasDeLosTipos(tipos: readonly Agregado[]): readonly Problema[] {
  for (const [posicion, tipo] of tipos.entries()) {
    if (!NOMBRE_DE_TIPO.test(tipo.nombre)) return [{ clase: 'nombre-de-tipo-no-valido', tipo: tipo.nombre }];
    if (tipos.findIndex(({ nombre }) => nombre === tipo.nombre) !== posicion) {
      return [{ clase: 'tipo-repetido', tipo: tipo.nombre }];
    }
    const problemas = problemasDe(tipo, declaraciones(tipos.slice(0, posicion), 'c++'));
    if (problemas.length > 0) return problemas;
  }
  return [];
}

const RAZONES: Readonly<Record<RazonDeCpp, string>> = {
  'sin-nombre': 'no tiene miembros con nombre, y en C una struct así no está permitida',
  bases: 'tiene clases base, y en C no las hay',
  solapables: 'usa `[[no_unique_address]]`, que es de C++',
  dentro: 'lleva dentro un tipo que solo existe en C++',
};

/** El problema en una frase, con las palabras de quien escribe la declaración. */
export function explicarProblema(problema: Problema): string {
  switch (problema.clase) {
    case 'miembros-de-mas':
      return `En la regla de esta mesa caben hasta ${problema.limite} miembros.`;
    case 'nombre-no-valido':
      return `El nombre \`${problema.nombre}\` no vale aquí: usa minúsculas, cifras y guiones bajos, y empieza por una letra.`;
    case 'nombre-repetido':
      return `Ya hay un miembro que se llama \`${problema.nombre}\`, y en una declaración cada nombre sale una sola vez.`;
    case 'tipo-desconocido':
      return `En esta mesa no hay ningún tipo que se llame \`${problema.tipo}\`.`;
    case 'tipo-de-cpp':
      return `El tipo \`${problema.tipo}\` ${RAZONES[problema.razon]}.`;
    case 'campo-no-entero':
      return problema.tipo === '__int128'
        ? 'La ABI no dice cómo se colocan los campos de bits de `__int128`, así que esta mesa no los admite.'
        : `Un campo de bits tiene que ser de un tipo entero, como \`unsigned\` o \`char\`, y \`${problema.tipo}\` no lo es.`;
    case 'ancho-no-valido':
      return problema.maximo === 1
        ? `Un \`${problema.tipo}\` admite un campo de bits de 1 bit, o de 0 si no tiene nombre.`
        : `Un \`${problema.tipo}\` tiene ${problema.maximo} bits: un campo de bits suyo puede tener de 1 a ${problema.maximo}, o 0 si no tiene nombre.`;
    case 'ancho-cero-con-nombre':
      return 'Un campo de bits de ancho cero no puede tener nombre: se escribe, por ejemplo, `unsigned : 0;`.';
    case 'sin-nombre-sin-bits':
      return 'Solo un campo de bits puede quedarse sin nombre.';
    case 'campo-con-extras':
      return 'Un campo de bits no puede ser un array ni un miembro flexible, ni llevar `alignas` o `[[no_unique_address]]`.';
    case 'cuantos-no-valido':
      return `Un array de esta mesa tiene entre 1 y ${problema.limite} elementos.`;
    case 'flexible-en-cpp':
      return 'C++ no tiene miembros de array flexible: son de C.';
    case 'flexible-en-union':
      return 'Una unión no puede tener un miembro de array flexible.';
    case 'flexible-no-ultimo':
      return 'El miembro de array flexible tiene que ser el último de la struct.';
    case 'flexible-solo':
      return 'Un miembro de array flexible necesita delante al menos otro miembro con nombre.';
    case 'flexible-con-extras':
      return 'En esta mesa, un miembro de array flexible no lleva `alignas` ni `[[no_unique_address]]`.';
    case 'alineacion-no-valida':
      return `La alineación ${conDosDecimales(problema.bytes)} no vale: tiene que ser una potencia de dos, y esta mesa llega hasta ${problema.limite}.`;
    case 'alineacion-menor':
      return `El miembro \`${problema.nombre}\` es un \`${problema.tipo}\`, que pide alineación ${problema.natural}: \`alignas(${problema.bytes})\` no puede bajarla.`;
    case 'solapable-en-c':
      return 'El atributo `[[no_unique_address]]` es de C++.';
    case 'solapable-no-clase':
      return `El atributo \`[[no_unique_address]]\` solo cambia algo en un miembro cuyo tipo es una clase, y \`${problema.nombre}\` no lo es.`;
    case 'solapable-en-union':
      return 'En una unión todos los miembros empiezan en el mismo byte: ahí `[[no_unique_address]]` no cambia nada.';
    case 'alineacion-menor-struct':
      return `La struct ya se alinea a ${problema.natural} sin pedirlo: pedirle ${problema.bytes} no puede bajar su alineación.`;
    case 'bases-en-c':
      return 'En C no hay clases base.';
    case 'bases-en-union':
      return 'Una unión no puede tener clases base.';
    case 'base-desconocida':
      return `En esta mesa no hay ninguna clase que se llame \`${problema.base}\`.`;
    case 'base-repetida':
      return `La clase \`${problema.base}\` ya es base: no puede serlo dos veces.`;
    case 'base-union':
      return `Una unión no puede ser clase base, y \`${problema.base}\` es una unión.`;
    case 'base-ambigua':
      return `La clase \`${problema.base}\` ya llega como base de \`${problema.dentroDe}\`: ponerla también como base directa la haría ambigua.`;
    case 'empaquetado-cpp':
      return 'Esta mesa solo empaqueta clases sin bases, sin miembros `[[no_unique_address]]` y con miembros POD: con los demás, GCC no empaqueta.';
    case 'relleno-discutido':
      return `La clase \`${problema.tipo}\` lleva dentro un miembro \`[[no_unique_address]]\` y le sobra sitio al final. GCC deja que lo aproveche lo que venga detrás y Clang no, así que esta mesa no la pone como base ni como miembro solapable.`;
    case 'vacio-tras-bits-discutido':
      return `El miembro vacío \`${problema.nombre}\` choca en el byte 0 justo detrás de un campo de bits a medio byte. Ahí GCC y Clang no siempre lo ponen en el mismo sitio, así que esta mesa evita esa combinación.`;
    case 'vacio-alineado-discutido':
      return `El miembro vacío \`${problema.nombre}\` no puede ir en el byte 0, porque allí ya hay otro de su tipo. Al buscarle otro, Clang respeta su \`alignas(${problema.bytes})\` y GCC no. Como no siempre acaban en el mismo sitio, esta mesa evita esa combinación.`;
    case 'bits-tras-vacio-discutido':
      return `El campo de bits \`${problema.nombre}\` va detrás de \`${problema.vacio}\`, un miembro vacío, con un byte a medias. GCC sigue en el bit por el que iba y Clang pasa al byte siguiente, así que esta mesa evita esa combinación.`;
    case 'sin-miembros-con-nombre':
      return problema.de === 'union'
        ? 'Una unión necesita al menos un miembro con nombre.'
        : 'En C, una struct necesita al menos un miembro con nombre.';
    case 'demasiado-grande':
      return `Así ocuparía ${problema.bytes} bytes, y la regla de esta mesa llega hasta ${problema.limite}.`;
    case 'nombre-de-tipo-no-valido':
      return `El nombre de tipo \`${problema.tipo}\` no vale aquí: empieza por mayúscula y sigue con letras y cifras.`;
    case 'tipo-repetido':
      return `Ya hay un tipo que se llama \`${problema.tipo}\`.`;
  }
}

/** Para quien ya tiene la disposición del entorno: la de un agregado concreto. */
export const disposicionDe = (tipo: string, { entorno }: Declaraciones): Disposicion | undefined =>
  entorno.find(({ nombre }) => nombre === tipo);
