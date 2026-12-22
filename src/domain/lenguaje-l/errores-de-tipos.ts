/** Los errores del comprobador de tipos. */
import {
  cambiar,
  codigo,
  enumerar,
  errorEn,
  insertarDetras,
  rodear,
  type Arreglo,
  type ErrorDeL,
} from './errores.ts';
import type { Expresion } from './ast.ts';
import { tramoVacio, unirTramos, type Tramo } from './posicion.ts';
import {
  PARTICULA,
  encaja,
  esNumerico,
  esPrimitivo,
  escribirTipoDeL,
  type CampoDeTipo,
  type Sobrecargada,
  type TipoDeEstructura,
  type TipoDeL,
} from './tipos.ts';

const error = errorEn('tipos');

const tipo = (t: TipoDeL): string => codigo(escribirTipoDeL(t));
const recibe = (cuantos: number): string =>
  cuantos === 0
    ? 'no recibe argumentos'
    : cuantos === 1
      ? 'recibe un argumento'
      : `recibe ${cuantos} argumentos`;
const enlistar = (campos: readonly CampoDeTipo[]): string =>
  campos.length === 0 ? 'no tiene campos' : `tiene ${enumerar(campos.map(({ nombre }) => codigo(nombre)))}`;

// Convertir de un tipo a otro

interface Conversion {
  readonly sugerencia: string;
  readonly arreglo: Arreglo | null;
}

/** Cómo pasar una expresión de un tipo a otro, si L tiene con qué. */
export function convertir(expresion: Expresion, de: TipoDeL, a: TipoDeL): Conversion {
  const { tramo } = expresion;
  const llamar = (funcion: string, sugerencia: string): Conversion => ({
    sugerencia,
    arreglo: rodear(tramo, `${funcion}(`, ')', `Convertir con \`${funcion}\``),
  });
  if (esPrimitivo(a, 'Num') && esPrimitivo(de, 'Ent')) {
    if (expresion.clase !== 'entero') return llamar('num', 'Conviértelo con `num(…)`.');
    const real = `${expresion.valor}.0`;
    return { sugerencia: `Escribe ${codigo(real)}, que ya es un \`Num\`.`, arreglo: cambiar(tramo, real) };
  }
  if (esPrimitivo(a, 'Ent') && esPrimitivo(de, 'Num')) {
    if (expresion.clase === 'real' && Number.isSafeInteger(expresion.valor)) {
      const entero = expresion.valor.toString();
      return { sugerencia: `Escribe ${codigo(entero)}, sin decimales.`, arreglo: cambiar(tramo, entero) };
    }
    return llamar('ent', 'Conviértelo con `ent(…)`, que quita los decimales.');
  }
  if (esPrimitivo(a, 'Texto') && esPrimitivo(de, 'Ent', 'Num', 'Bool')) {
    return llamar('texto', 'Conviértelo con `texto(…)`.');
  }
  if (esPrimitivo(a, 'Bool') && esNumerico(de)) {
    const cero = esPrimitivo(de, 'Ent') ? '0' : '0.0';
    return {
      sugerencia: `Di con qué lo comparas. Para saber si no es cero, escribe \`!= ${cero}\` detrás.`,
      arreglo: insertarDetras(tramo, ` != ${cero}`, `Comparar con \`${cero}\``),
    };
  }
  return { sugerencia: `Pon aquí un valor de tipo ${tipo(a)}.`, arreglo: null };
}

// Los tipos escritos en el programa

export const tipoSinDeclarar = (nombre: string, parecido: string | null, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'tipo-sin-declarar',
    mensaje: `No hay ningún tipo ${codigo(nombre)}.`,
    motivo:
      'Los tipos de L son `Ent`, `Num`, `Bool`, `Texto`, las funciones y las estructuras declaradas más arriba.',
    sugerencia:
      parecido === null
        ? `Declara antes \`estructura ${nombre} { … }\`, o usa otro tipo.`
        : `¿Querías escribir ${codigo(parecido)}?`,
    tramo,
    arreglo: parecido === null ? null : cambiar(tramo, parecido),
  });

export const tipoDentroDeSi = (nombre: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'tipo-dentro-de-si',
    mensaje: `${codigo(nombre)} no puede tener dentro otro ${codigo(nombre)}.`,
    motivo:
      'Cada uno llevaría otro dentro y no se acabaría nunca. Una estructura solo usa tipos declarados antes que ella.',
    sugerencia: 'Guarda en ese campo un dato de otro tipo.',
    tramo,
  });

export const tipoDespues = (nombre: string, declaracion: Tramo, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'tipo-despues',
    mensaje: `La estructura ${codigo(nombre)} se declara más abajo.`,
    motivo: 'L lee el programa de arriba abajo, y aquí todavía no la conoce.',
    sugerencia: 'Sube su declaración por encima de esta línea.',
    tramo,
    relacionado: { tramo: declaracion, texto: `Aquí se declara ${codigo(nombre)}.` },
  });

export const nadaNoEsUnTipoDeDato = (que: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'nada-como-tipo',
    mensaje: `${que} no puede ser \`Nada\`.`,
    motivo:
      '`Nada` dice que una función no devuelve nada. No hay ningún valor de ese tipo que se pueda guardar.',
    sugerencia: 'Usa `Ent`, `Num`, `Bool`, `Texto`, una estructura o una función.',
    tramo,
  });

export const tipoRepetido = (nombre: string, primera: Tramo | null, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'tipo-repetido',
    mensaje: `Ya hay un tipo ${codigo(nombre)}.`,
    motivo:
      primera === null
        ? 'Ese tipo viene con L.'
        : 'Cada estructura necesita un nombre que no tenga ningún otro tipo.',
    sugerencia: 'Elige otro nombre para esta estructura.',
    tramo,
    relacionado:
      primera === null ? null : { tramo: primera, texto: `La primera estructura ${codigo(nombre)}.` },
  });

export const campoRepetido = (nombre: string, primero: Tramo, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'campo-repetido',
    mensaje: `El campo ${codigo(nombre)} está dos veces.`,
    motivo: 'Con dos campos iguales no se sabría cuál de los dos leer.',
    sugerencia: 'Quita uno o cámbiale el nombre.',
    tramo,
    relacionado: { tramo: primero, texto: `El primer ${codigo(nombre)}.` },
  });

// Lo que se guarda y lo que se pasa

/** Un sitio que pide un tipo concreto: «`x`», «el argumento 1 de `f`», «la condición de un `si`». */
export interface Sitio {
  readonly que: string;
  readonly motivo: string;
}

export function noCoincide(
  { que, motivo }: Sitio,
  { esperado, recibido }: { readonly esperado: TipoDeL; readonly recibido: TipoDeL },
  expresion: Expresion,
): ErrorDeL {
  const { sugerencia, arreglo } = convertir(expresion, recibido, esperado);
  return error({
    codigo: 'no-coincide',
    mensaje: `${que} es ${tipo(esperado)} y esto es ${tipo(recibido)}.`,
    motivo,
    sugerencia,
    tramo: expresion.tramo,
    arreglo,
  });
}

export const sinValor = (que: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'sin-valor',
    mensaje: `${que} no devuelve nada, y aquí hace falta un valor.`,
    motivo: 'Una función sin `->` solo hace cosas. No hay nada que guardar ni que pasar a otra.',
    sugerencia: 'Llámala en una sentencia aparte.',
    tramo,
  });

export const varConFuncion = (nombre: string, elTipo: TipoDeL, palabra: Tramo): ErrorDeL =>
  error({
    codigo: 'var-con-funcion',
    mensaje: `Una \`var\` solo guarda datos, y ${codigo(nombre)} es ${tipo(elTipo)}.`,
    motivo:
      'Si una variable que cambia pudiera guardar funciones, una función podría acabar llamándose a sí misma por ese camino y el programa no terminaría.',
    sugerencia: 'Declárala con `sea`.',
    tramo: palabra,
    arreglo: cambiar(palabra, 'sea', `Declarar \`${nombre}\` con \`sea\``),
  });

// Los operadores

/** Los dos lados de un operador, con su tipo. */
export interface Lados {
  readonly operador: string;
  readonly tramoOperador: Tramo;
  readonly izquierdo: Expresion;
  readonly derecho: Expresion;
  readonly deIzquierdo: TipoDeL;
  readonly deDerecho: TipoDeL;
}

const losDos = ({ deIzquierdo, deDerecho }: Lados): string =>
  encaja(deIzquierdo, deDerecho)
    ? `dos ${tipo(deIzquierdo)}`
    : `un ${tipo(deIzquierdo)} y un ${tipo(deDerecho)}`;

/** Entre un `Ent` y un `Num`, el que se convierte es el `Ent`: no pierde los decimales del otro. */
function igualar(lados: Lados): Conversion {
  const { izquierdo, derecho, deIzquierdo, deDerecho } = lados;
  return esPrimitivo(deIzquierdo, 'Ent')
    ? convertir(izquierdo, deIzquierdo, deDerecho)
    : convertir(derecho, deDerecho, deIzquierdo);
}

export function operandosDeNumero(lados: Lados): ErrorDeL {
  const { operador, tramoOperador, izquierdo, derecho, deIzquierdo, deDerecho } = lados;
  const tramo = unirTramos(izquierdo.tramo, derecho.tramo);
  const mensaje = `${codigo(operador)} no puede con ${losDos(lados)}.`;
  if (esNumerico(deIzquierdo) && esNumerico(deDerecho)) {
    const { sugerencia, arreglo } = igualar(lados);
    return error({
      codigo: 'mezcla-de-numeros',
      mensaje,
      motivo:
        'L no pasa un `Ent` a `Num` por su cuenta, porque un entero de más de 53 bits puede perder cifras al convertirse.',
      sugerencia,
      tramo,
      arreglo,
    });
  }
  const hayTexto = [deIzquierdo, deDerecho].some((t) => esPrimitivo(t, 'Texto'));
  if (operador === '+' && hayTexto) {
    const aTexto = (expresion: Expresion, de: TipoDeL): Arreglo['cambios'] =>
      esPrimitivo(de, 'Texto') ? [] : rodear(expresion.tramo, 'texto(', ')', '').cambios;
    const seArregla = [deIzquierdo, deDerecho].every((t) => esPrimitivo(t, 'Ent', 'Num', 'Bool', 'Texto'));
    return error({
      codigo: 'suma-de-textos',
      mensaje,
      motivo: 'Para unir dos textos L tiene su propio operador, `++`. El `+` solo suma números.',
      sugerencia: 'Usa `++`, y pasa a `Texto` con `texto(…)` lo que no lo sea.',
      tramo,
      arreglo: seArregla
        ? {
            rotulo: 'Unir con `++`',
            cambios: [
              ...aTexto(izquierdo, deIzquierdo),
              { tramo: tramoOperador, nuevo: '++' },
              ...aTexto(derecho, deDerecho),
            ],
          }
        : null,
    });
  }
  return error({
    codigo: 'operandos',
    mensaje,
    motivo: `${codigo(operador)} trabaja con dos \`Ent\` o con dos \`Num\`.`,
    sugerencia: 'Revisa qué hay a cada lado.',
    tramo,
  });
}

/** Un operador que solo admite un tipo: `++` con `Texto`, y `y`, `o` y `no` con `Bool`. */
export function operandoDe(
  operador: string,
  esperado: TipoDeL,
  recibido: TipoDeL,
  expresion: Expresion,
): ErrorDeL {
  const { sugerencia, arreglo } = convertir(expresion, recibido, esperado);
  return error({
    codigo: 'operando',
    mensaje: `${codigo(operador)} necesita un ${tipo(esperado)} y esto es ${tipo(recibido)}.`,
    motivo: 'L no cambia un valor de tipo por su cuenta.',
    sugerencia,
    tramo: expresion.tramo,
    arreglo,
  });
}

export const signoDe = (recibido: TipoDeL, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'signo',
    mensaje: `El signo \`-\` se le cambia a un número, y esto es ${tipo(recibido)}.`,
    motivo: 'Solo `Ent` y `Num` tienen signo.',
    sugerencia: esPrimitivo(recibido, 'Bool')
      ? 'Para dar la vuelta a un `Bool` se usa `no`.'
      : 'Revisa lo que hay detrás del `-`.',
    tramo,
  });

export function noSeCompara(lados: Lados): ErrorDeL {
  const { operador, izquierdo, derecho, deIzquierdo, deDerecho } = lados;
  const tramo = unirTramos(izquierdo.tramo, derecho.tramo);
  if (esNumerico(deIzquierdo) && esNumerico(deDerecho)) return operandosDeNumero(lados);
  const entera = [deIzquierdo, deDerecho].find((t) => t.clase === 'estructura' || t.clase === 'funcion');
  if (entera === undefined) {
    return error({
      codigo: 'comparar-tipos-distintos',
      mensaje: `No se puede comparar ${losDos(lados).replace(' y un ', ' con un ')}.`,
      motivo: `Los dos lados de ${codigo(operador)} tienen que ser del mismo tipo.`,
      sugerencia: 'Convierte uno de los dos, o revisa si querías comparar otra cosa.',
      tramo,
    });
  }
  return error({
    codigo: 'no-se-compara',
    mensaje: `${codigo(operador)} no compara ${tipo(entera)}.`,
    motivo:
      entera.clase === 'funcion'
        ? 'Dos funciones son iguales si dan lo mismo con todos los argumentos, y eso no hay programa que lo sepa siempre.'
        : 'L no decide por ti qué significa que dos estructuras sean iguales.',
    sugerencia:
      entera.clase === 'funcion'
        ? 'Compara lo que devuelven.'
        : 'Compara los campos que te importen, como en `a.x == b.x`.',
    tramo,
  });
}

// Las llamadas

/** `enOtraLinea` dice si el paréntesis está en la línea siguiente: entonces lo que falta suele ser un `;`. */
export const noEsFuncion = (recibido: TipoDeL, expresion: Expresion, enOtraLinea: boolean): ErrorDeL =>
  error({
    codigo: 'no-es-funcion',
    mensaje: `Esto es ${tipo(recibido)} y no se puede llamar.`,
    motivo: enOtraLinea
      ? 'El paréntesis está en otra línea. Para L los saltos de línea no separan nada, así que lo lee como una llamada.'
      : 'Los paréntesis detrás de un valor llaman a una función.',
    sugerencia: enOtraLinea
      ? 'Si son dos sentencias, falta un `;` al final de la primera.'
      : 'Si querías multiplicar, escribe `*` antes del paréntesis.',
    tramo: expresion.tramo,
    arreglo: enOtraLinea ? insertarDetras(expresion.tramo, ';', 'Poner `;`') : null,
  });

export const numeroDeArgumentos = (
  que: string,
  { esperados, recibidos }: { readonly esperados: number; readonly recibidos: number },
  sugerencia: string,
  tramo: Tramo,
): ErrorDeL =>
  error({
    codigo: 'numero-de-argumentos',
    mensaje: `${que} ${recibe(esperados)} y aquí hay ${recibidos}.`,
    motivo: 'Cada parámetro necesita su argumento, en el mismo orden.',
    sugerencia,
    tramo,
  });

export const sobrecargadaSuelta = (nombre: Sobrecargada, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'sobrecargada-suelta',
    mensaje: `${codigo(nombre)} solo se puede llamar.`,
    motivo: `Hay varias funciones ${codigo(nombre)}, una por cada tipo, y el argumento decide cuál se usa. Sin argumento no se sabe.`,
    sugerencia: `Métela en una función tuya, como \`fn(x: Num) -> ${nombre === 'texto' ? 'Texto' : 'Num'} { devuelve ${nombre === 'texto' || nombre === 'abs' ? `${nombre}(x)` : `${nombre}(x, 0.0)`}; }\`.`,
    tramo,
  });

export function sinVersion(
  nombre: Sobrecargada,
  recibidos: readonly { readonly expresion: Expresion; readonly tipo: TipoDeL }[],
  tramo: Tramo,
): ErrorDeL {
  const [primero, segundo] = recibidos;
  const mezcla =
    primero !== undefined && segundo !== undefined && esNumerico(primero.tipo) && esNumerico(segundo.tipo);
  const { sugerencia, arreglo } = mezcla
    ? igualar({
        operador: nombre,
        tramoOperador: tramo,
        izquierdo: primero.expresion,
        derecho: segundo.expresion,
        deIzquierdo: primero.tipo,
        deDerecho: segundo.tipo,
      })
    : {
        sugerencia:
          nombre === 'texto'
            ? 'Pasa a texto cada campo por separado y únelos con `++`.'
            : 'Revisa qué le estás dando.',
        arreglo: null,
      };
  const admite =
    nombre === 'texto'
      ? 'un `Ent`, un `Num`, un `Bool` o un `Texto`'
      : nombre === 'abs'
        ? 'un `Ent` o un `Num`'
        : 'dos `Ent` o dos `Num`';
  return error({
    codigo: 'sin-version',
    mensaje: `No hay ${codigo(nombre)} para ${enumerar(recibidos.map((r) => tipo(r.tipo)))}.`,
    motivo: `${codigo(nombre)} admite ${admite}.`,
    sugerencia,
    tramo,
    arreglo,
  });
}

// Las estructuras

export const estructuraSinDeclarar = (nombre: string, parecido: string | null, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'estructura-sin-declarar',
    mensaje: `No hay ninguna estructura ${codigo(nombre)}.`,
    motivo: 'Un nombre con llaves detrás hace una estructura nueva, y tiene que estar declarada más arriba.',
    sugerencia:
      parecido === null
        ? `Declara antes \`estructura ${nombre} { … }\`.`
        : `¿Querías escribir ${codigo(parecido)}?`,
    tramo,
    arreglo: parecido === null ? null : cambiar(tramo, parecido),
  });

export const noTieneCampos = (que: string, recibido: TipoDeL, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'sin-campos',
    mensaje: `Esto es ${tipo(recibido)} y no tiene campos.`,
    motivo: `${que} trabaja con estructuras.`,
    sugerencia: 'Revisa lo que hay delante.',
    tramo,
  });

export const campoDesconocido = (
  { nombre: estructura, numero, campos }: TipoDeEstructura,
  campo: string,
  parecido: string | null,
  tramo: Tramo,
): ErrorDeL =>
  error({
    codigo: 'campo-desconocido',
    mensaje: `${codigo(estructura)} no tiene ningún campo ${codigo(campo)}.`,
    motivo: `La estructura ${codigo(estructura)} ${enlistar(campos)}.`,
    sugerencia:
      parecido === null
        ? `Usa uno de sus campos${numero === PARTICULA.numero ? '' : ', o añádelo a su declaración'}.`
        : `¿Querías escribir ${codigo(parecido)}?`,
    tramo,
    arreglo: parecido === null ? null : cambiar(tramo, parecido),
  });

export const faltanCampos = (estructura: string, faltan: readonly CampoDeTipo[], tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'faltan-campos',
    mensaje: `A este ${codigo(estructura)} le ${faltan.length === 1 ? 'falta' : 'faltan'} ${enumerar(
      faltan.map(({ nombre }) => codigo(nombre)),
    )}.`,
    motivo: 'Una estructura nueva se hace con todos sus campos. L no los rellena con ceros.',
    sugerencia: `Añade ${enumerar(faltan.map((campo) => codigo(`${campo.nombre}: …`)))}.`,
    tramo,
  });

// Lo que devuelve una función

export const faltaDevuelve = (
  que: string,
  retorno: TipoDeL,
  { tramo, salida }: { readonly tramo: Tramo; readonly salida: Tramo },
): ErrorDeL =>
  error({
    codigo: 'falta-devuelve',
    mensaje: `${que} tiene que devolver ${tipo(retorno)}, y hay un camino que llega al final sin hacerlo.`,
    motivo:
      'L mira cada `si` y exige que las dos ramas devuelvan, o que haya un `devuelve` después. No calcula si la condición se cumple siempre.',
    sugerencia: 'Pon un `devuelve` al final, o completa el `sino` que falta.',
    tramo,
    relacionado: { tramo: salida, texto: 'Por aquí se sale sin devolver nada.' },
  });

export const devuelveVacio = (retorno: TipoDeL, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'devuelve-vacio',
    mensaje: `Aquí hay que devolver ${tipo(retorno)}.`,
    motivo: 'La función dice detrás de `->` qué devuelve, y quien la llama cuenta con ello.',
    sugerencia: 'Escribe el valor detrás de `devuelve`.',
    tramo,
  });

/** `antesDelCuerpo` es el sitio donde iría el `->`. */
/** `cuerpo` es el bloque de la función; `null` si es `principal`, que no puede devolver nada. */
export function devuelveDeMas(recibido: TipoDeL, tramo: Tramo, cuerpo: Tramo | null): ErrorDeL {
  const falta = `-> ${escribirTipoDeL(recibido)}`;
  return error({
    codigo: 'devuelve-de-mas',
    mensaje: `Esta función no dice que devuelva nada, y aquí devuelve ${tipo(recibido)}.`,
    motivo:
      cuerpo === null
        ? 'A `principal` la llama quien ejecuta el programa, y no espera ningún resultado.'
        : 'Lo que devuelve una función se escribe detrás de sus parámetros. Si no está, no devuelve nada.',
    sugerencia:
      cuerpo === null
        ? 'Quita el valor y deja `devuelve;`. Para que se lea, pásaselo a `escribe`.'
        : `Añade ${codigo(falta)} antes de la llave de la función.`,
    tramo,
    arreglo:
      cuerpo === null ? null : cambiar(tramoVacio(cuerpo.inicio), `${falta} `, `Añadir ${codigo(falta)}`),
  });
}

/** `devuelve f();` cuando `f` no devuelve nada. */
export const devuelveNada = (que: string, sentencia: Tramo, valor: Tramo): ErrorDeL =>
  error({
    codigo: 'devuelve-nada',
    mensaje: `${que} no devuelve nada, así que no hay nada que devolver.`,
    motivo: 'Detrás de `devuelve` va un valor, y esta llamada no lo da.',
    sugerencia: 'Llámala primero y sal después con `devuelve;`.',
    tramo: valor,
    arreglo: {
      rotulo: 'Separar la llamada',
      cambios: [
        { tramo: { inicio: sentencia.inicio, fin: valor.inicio }, nuevo: '' },
        { tramo: tramoVacio(sentencia.fin), nuevo: ' devuelve;' },
      ],
    },
  });

// Las funciones que llama el anfitrión

export const firmaDeRegla = (nombre: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'firma-de-regla',
    mensaje: `La regla ${codigo(nombre)} no tiene los parámetros o el resultado de una regla.`,
    motivo:
      'Quien mueve las partículas llama a todas las reglas igual: les da una `Particula` y el tiempo que pasa, y espera otra `Particula`.',
    sugerencia: `Escribe \`regla ${nombre}(p: Particula, dt: Num) -> Particula { … }\`.`,
    tramo,
  });

export const firmaDePrincipal = (tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'firma-de-principal',
    mensaje: '`principal` no recibe ni devuelve nada.',
    motivo:
      'Es la función con la que empieza el programa. Nadie le puede dar argumentos ni recoger su resultado.',
    sugerencia: 'Escribe `fn principal() { … }`.',
    tramo,
  });
