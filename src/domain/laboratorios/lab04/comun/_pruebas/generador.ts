/**
 * Declaraciones al azar, siempre las mismas para la misma semilla. Las usan las pruebas de propiedades
 * de la disposición y el contraste con GCC y Clang de `pruebas/lab04/struct`.
 *
 * Cada caso trae hasta cuatro tipos definidos antes (`T0` a `T3`) y la struct o unión que se mide (`S`).
 * Se sortea todo lo que el modelo sabe colocar y se descarta lo que `problemasDe` no acepta, así que
 * cada caso es una declaración que compilan los dos compiladores.
 */
import { crearAzar, tirarEntero, tirarReal } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import type { Agregado, Lenguaje, Miembro } from '../declaracion.ts';
import { disponer, formaDeMiembro } from '../disposicion.ts';
import { ESCALARES } from '../tipos.ts';
import { MAXIMA_ALINEACION, declaraciones, problemasDe, problemasDeLosTipos } from '../validacion.ts';
import type { Declaraciones } from '../validacion.ts';

export interface Caso {
  readonly lenguaje: Lenguaje;
  readonly tipos: readonly Agregado[];
  readonly agregado: Agregado;
}

/** Las tiradas encadenadas, para no pasar el generador de mano en mano en cada sorteo. */
interface Dado {
  readonly entero: (minimo: number, maximo: number) => number;
  readonly probable: (probabilidad: number) => boolean;
  readonly uno: <T>(opciones: readonly T[]) => T;
  readonly azar: () => Azar;
}

function crearDado(inicial: Azar): Dado {
  let azar = inicial;
  const entero = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  return {
    entero,
    probable: (probabilidad) => {
      const tirada = tirarReal(azar);
      azar = tirada.azar;
      return tirada.valor < probabilidad;
    },
    uno: (opciones) => {
      const elegida = opciones[entero(0, opciones.length - 1)];
      if (elegida === undefined) throw new Error('No hay nada entre lo que elegir');
      return elegida;
    },
    azar: () => azar,
  };
}

const ENTEROS = ESCALARES.filter(({ anchoMaximo }) => anchoMaximo > 0);
const MAXIMO_DE_INTENTOS = 1000;

/** Una alineación que se puede pedir para algo que ya se alinea a `natural`: `natural` por 1, 2, 4 u 8. */
function alineacionMayor(dado: Dado, natural: number): number {
  const veces = Math.log2(MAXIMA_ALINEACION / natural);
  return natural * 2 ** dado.entero(0, Math.min(3, veces));
}

interface Sitio {
  readonly contexto: Declaraciones;
  readonly clase: 'struct' | 'union';
}

function sortearMiembro(dado: Dado, posicion: number, { contexto, clase }: Sitio): Miembro {
  const nombre = `m${posicion}`;
  const tirada = dado.entero(0, 99);
  if (tirada < 28) {
    const { nombre: tipo, anchoMaximo } = dado.uno(ENTEROS);
    if (dado.probable(0.12)) return { nombre, tipo, bits: 0, anonimo: true };
    const bits = dado.entero(1, anchoMaximo);
    return dado.probable(0.12) ? { nombre, tipo, bits, anonimo: true } : { nombre, tipo, bits };
  }
  // En C++, más clases: lo delicado es qué pasa con las vacías cuando están unas dentro de otras.
  const clasesHasta = contexto.lenguaje === 'c++' ? 60 : 42;
  let miembro: Miembro;
  if (tirada < clasesHasta && contexto.tipos.length > 0) {
    const tipo = dado.uno(contexto.tipos).nombre;
    const solapable = contexto.lenguaje === 'c++' && clase === 'struct' && dado.probable(0.4);
    if (solapable) miembro = { nombre, tipo, solapable: true };
    else miembro = dado.probable(0.25) ? { nombre, tipo, cuantos: dado.entero(1, 3) } : { nombre, tipo };
  } else {
    const tipo = dado.uno(ESCALARES).nombre;
    miembro = tirada < clasesHasta + 12 ? { nombre, tipo, cuantos: dado.entero(1, 4) } : { nombre, tipo };
  }
  const natural = formaDeMiembro(miembro, contexto)?.alineacion ?? 1;
  return dado.probable(0.12) ? { ...miembro, alinear: alineacionMayor(dado, natural) } : miembro;
}

function sortearAgregado(
  dado: Dado,
  nombre: string,
  contexto: Declaraciones,
  { principal }: { readonly principal: boolean },
): Agregado {
  const enCpp = contexto.lenguaje === 'c++';
  const clases = contexto.tipos.filter(({ clase }) => clase === 'struct');
  if (enCpp && !principal && dado.probable(0.35)) {
    return dado.probable(0.3)
      ? { nombre, clase: 'struct', miembros: [], alinear: 2 ** dado.entero(1, 4) }
      : { nombre, clase: 'struct', miembros: [] };
  }
  const clase = dado.probable(enCpp ? 0.25 : 0.15) ? 'union' : 'struct';
  const bases =
    enCpp && clase === 'struct' && clases.length > 0 && dado.probable(0.25)
      ? [...new Set([dado.uno(clases).nombre, dado.uno(clases).nombre])].slice(0, dado.entero(1, 2))
      : [];
  const cuantos = clase === 'union' ? dado.entero(1, 4) : dado.entero(1, principal ? 8 : 4);
  const sitio = { contexto, clase } as const;
  const miembros = Array.from({ length: cuantos }, (_, posicion) => sortearMiembro(dado, posicion, sitio));
  if (principal && !enCpp && clase === 'struct' && dado.probable(0.25)) {
    const tipo =
      dado.probable(0.8) || contexto.tipos.length === 0
        ? dado.uno(ESCALARES).nombre
        : dado.uno(contexto.tipos).nombre;
    miembros.push({ nombre: `m${cuantos}`, tipo, flexible: true });
  }
  const sinAlinear: Agregado = {
    nombre,
    clase,
    ...(bases.length > 0 ? { bases } : {}),
    miembros,
    ...(dado.probable(0.15) ? { empaquetado: true } : {}),
  };
  if (!dado.probable(0.12) || problemasDe(sinAlinear, contexto).length > 0) return sinAlinear;
  return { ...sinAlinear, alinear: alineacionMayor(dado, disponer(sinAlinear, contexto).alineacion) };
}

function sortearCaso(dado: Dado): Caso {
  const lenguaje: Lenguaje = dado.probable(0.5) ? 'c' : 'c++';
  const tipos: Agregado[] = [];
  const cuantosTipos = dado.entero(0, 4);
  for (let intento = 0; tipos.length < cuantosTipos && intento < MAXIMO_DE_INTENTOS; intento += 1) {
    const candidato = sortearAgregado(dado, `T${tipos.length}`, declaraciones(tipos, lenguaje), {
      principal: false,
    });
    const valido =
      problemasDeLosTipos([...tipos, candidato]).length === 0 &&
      (lenguaje === 'c++' || problemasDe(candidato, declaraciones(tipos, 'c')).length === 0);
    if (valido) tipos.push(candidato);
  }
  const contexto = declaraciones(tipos, lenguaje);
  for (let intento = 0; intento < MAXIMO_DE_INTENTOS; intento += 1) {
    const agregado = sortearAgregado(dado, 'S', contexto, { principal: true });
    if (problemasDe(agregado, contexto).length === 0) return { lenguaje, tipos, agregado };
  }
  throw new Error('El generador no encuentra una declaración válida');
}

/** `cuantos` casos a partir de `semilla`, siempre los mismos. */
export function generarCasos(semilla: number, cuantos: number): readonly Caso[] {
  const dado = crearDado(crearAzar(semilla));
  return Array.from({ length: cuantos }, () => sortearCaso(dado));
}

/** Un caso cualquiera y el generador siguiente: para las propiedades, que reciben una semilla. */
export function generarCaso(azar: Azar): { readonly valor: Caso; readonly azar: Azar } {
  const dado = crearDado(azar);
  const valor = sortearCaso(dado);
  return { valor, azar: dado.azar() };
}
