/** Los errores del resolutor de nombres. */
import { cambiar, codigo, errorEn, type ErrorDeL } from './errores.ts';
import { decirPosicion, type Tramo } from './posicion.ts';

const error = errorEn('nombres');

const noDeclarado = (nombre: string): string => `${codigo(nombre)} no está declarado aquí.`;

export const sinDeclarar = (nombre: string, parecido: string | null, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'sin-declarar',
    mensaje: noDeclarado(nombre),
    motivo: 'Un nombre se puede usar desde que termina su declaración hasta el final de su bloque.',
    sugerencia:
      parecido === null
        ? `Declara ${codigo(nombre)} antes, o revisa cómo está escrito.`
        : `¿Querías escribir ${codigo(parecido)}?`,
    tramo,
    arreglo: parecido === null ? null : cambiar(tramo, parecido),
  });

export const nombreDeOtroLenguaje = (nombre: string, enL: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'nombre-de-otro-lenguaje',
    mensaje: noDeclarado(nombre),
    motivo: `Lo que otros lenguajes llaman ${codigo(nombre)}, aquí es ${codigo(enL)}.`,
    sugerencia: `Escribe ${codigo(enL)}.`,
    tramo,
    arreglo: cambiar(tramo, enL),
  });

/** Algo que se usa mientras se declara: una función que se llama a sí misma, o una variable sin valor todavía. */
export const dentroDeSiMisma = (
  nombre: string,
  { tramo: declaracion, esFuncion }: { readonly tramo: Tramo; readonly esFuncion: boolean },
  tramo: Tramo,
): ErrorDeL =>
  error({
    codigo: 'dentro-de-si-misma',
    ...(esFuncion
      ? {
          mensaje: noDeclarado(nombre),
          motivo:
            'Un nombre empieza a existir cuando termina su declaración, y esta no ha terminado. Por eso en L no hay recursión, y por eso todos los programas acaban.',
          sugerencia: 'Para repetir algo usa `para`, con las vueltas que hagan falta como mucho.',
        }
      : {
          mensaje: `${codigo(nombre)} todavía no tiene valor aquí.`,
          motivo: 'Una variable empieza a existir cuando termina su declaración, y esta es la declaración.',
          sugerencia: 'Empieza por un valor que no la use, o revisa si querías escribir otro nombre.',
        }),
    tramo,
    relacionado: { tramo: declaracion, texto: `Todavía se está declarando ${codigo(nombre)}.` },
  });

export const declaradoDespues = (nombre: string, declaracion: Tramo, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'declarado-despues',
    mensaje: noDeclarado(nombre),
    motivo: `Se declara más abajo, en la ${decirPosicion(declaracion.inicio)}, y L lee el programa de arriba abajo.`,
    sugerencia: 'Sube su declaración por encima de esta línea.',
    tramo,
    relacionado: { tramo: declaracion, texto: `Aquí se declara ${codigo(nombre)}.` },
  });

export const fueraDeSuBloque = (nombre: string, declaracion: Tramo, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'fuera-de-su-bloque',
    mensaje: noDeclarado(nombre),
    motivo:
      'Existía dentro de un bloque que ya se ha cerrado, y lo que se declara en un bloque se acaba con él.',
    sugerencia: 'Si lo necesitas después, declara la variable antes de abrir el bloque.',
    tramo,
    relacionado: { tramo: declaracion, texto: `Aquí se declaró ${codigo(nombre)}.` },
  });

export const estructuraComoValor = (nombre: string, ejemplo: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'estructura-como-valor',
    mensaje: `${codigo(nombre)} es una estructura, y aquí hace falta un valor.`,
    motivo: 'El nombre de una estructura dice qué campos tiene. Un valor suyo se hace dando cada campo.',
    sugerencia: `Escribe ${codigo(ejemplo)}.`,
    tramo,
  });

/**
 * `cambiarla` es la palabra que sobra si lo que se quería era cambiar el valor de la primera; `null` si eso no
 * se puede hacer, porque alguna de las dos no es una variable de esa función.
 */
export const nombreRepetido = (
  nombre: string,
  primera: { readonly tramo: Tramo; readonly mutable: boolean },
  cambiarla: string | null,
  tramo: Tramo,
): ErrorDeL =>
  error({
    codigo: 'nombre-repetido',
    mensaje: `${codigo(nombre)} ya está declarado en este bloque.`,
    motivo:
      'Dentro de un bloque, cada nombre se declara una sola vez. En un bloque interior sí se puede repetir.',
    sugerencia:
      cambiarla === null
        ? 'Elige otro nombre para una de las dos.'
        : `Elige otro nombre. Si querías cambiar su valor, ${primera.mutable ? '' : 'declara la primera con `var` y '}quita de aquí ${codigo(cambiarla)}.`,
    tramo,
    relacionado: { tramo: primera.tramo, texto: `La primera declaración de ${codigo(nombre)}.` },
  });

/** Por qué no cambia cada cosa que tiene nombre. */
export type Fijo = 'anfitrion' | 'nativa' | 'global' | 'parametro' | 'para' | 'local';
const PORQUE_NO_CAMBIA: Readonly<Record<Fijo | 'funcion', string>> = {
  funcion: 'Es una función, y las funciones no se cambian por otra cosa.',
  anfitrion: 'Lo pone quien ejecuta el programa, y vale lo mismo de principio a fin.',
  nativa: 'Es una función que ya viene con L.',
  global: 'Lo que se declara fuera de las funciones no cambia nunca.',
  parametro: 'Un parámetro vale lo que le dan en la llamada hasta que la función termina.',
  para: 'La variable de un `para` la cambia el propio bucle en cada vuelta.',
  local: 'Lo que se declara con `sea` no cambia. Lo que se declara con `var`, sí.',
};

/** `palabra` es el `sea` de su declaración, si cambiarlo por `var` lo arregla. */
export const noCambia = (
  nombre: string,
  fijo: Fijo | 'funcion',
  { declaracion, palabra }: { readonly declaracion: Tramo | null; readonly palabra: Tramo | null },
  tramo: Tramo,
): ErrorDeL =>
  error({
    codigo: 'no-cambia',
    mensaje: `A ${codigo(nombre)} no se le puede dar otro valor.`,
    motivo: PORQUE_NO_CAMBIA[fijo],
    sugerencia:
      palabra !== null
        ? `Declara ${codigo(nombre)} con \`var\`.`
        : fijo === 'nativa' || fijo === 'funcion'
          ? 'Declara una variable tuya con otro nombre.'
          : `Copia su valor en una variable tuya: \`var otra = ${nombre};\`.`,
    tramo,
    relacionado:
      declaracion === null ? null : { tramo: declaracion, texto: `Aquí se declara ${codigo(nombre)}.` },
    arreglo: palabra === null ? null : cambiar(palabra, 'var', `Declarar \`${nombre}\` con \`var\``),
  });
