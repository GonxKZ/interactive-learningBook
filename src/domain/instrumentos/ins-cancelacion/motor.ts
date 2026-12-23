/**
 * b² − 4ac en una máquina que guarda pocas cifras decimales, operación a operación. Los productos se
 * redondean y la resta, casi siempre, no; al final se compara con lo que tenía que salir.
 */
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { maximoErrorRelativo, redondearDecimal } from '../../numeros/decimal.ts';
import { absoluto, clave, comparar, deClave, deTexto, multiplicar, restar } from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import {
  MAS_CIFRAS,
  MENOS_CIFRAS,
  OPERACIONES,
  datoDe,
  decimal,
  enLetras,
  errorFinal,
  exactoDe,
  guardadoDe,
  lugaresIguales,
  operacionQueToca,
  operandosDe,
  operar,
  porcentaje,
  seParecen,
  sinRedondear,
} from './lectura.ts';
import type { Dato, Estado, Operacion } from './lectura.ts';
import { examinar, piezas, todasLasPiezas } from './piezas.ts';

export type { Estado } from './lectura.ts';

export interface Configuracion {
  readonly a: string;
  readonly b: string;
  readonly c: string;
  /** Cifras decimales que guarda la máquina, de 2 a 7. */
  readonly cifras: number;
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'escribir'; readonly dato: Dato; readonly texto: string }
  | { readonly tipo: 'cifras'; readonly cuantas: number };

export interface Suceso {
  readonly tipo: 'opera' | 'compara' | 'cambia' | 'no-procede';
  readonly texto: string;
  readonly piezas: readonly string[];
}

type Paso = Transicion<Estado, Suceso>;

/** Los del artículo de Goldberg, para cuando lo escrito no se entiende. */
const DE_GOLDBERG: Readonly<Record<Dato, string>> = { a: '61/50', b: '167/50', c: '57/25' };

const cabeLaPrecision = (cifras: number): boolean =>
  Number.isInteger(cifras) && cifras >= MENOS_CIFRAS && cifras <= MAS_CIFRAS;

function iniciar({ cifras, ...textos }: Configuracion): Estado {
  const leer = (dato: Dato): string => {
    const valor = deTexto(textos[dato]);
    return valor === null ? DE_GOLDBERG[dato] : clave(valor);
  };
  return {
    cifras: cabeLaPrecision(cifras) ? cifras : 3,
    escritos: { a: leer('a'), b: leer('b'), c: leer('c') },
    guardados: {},
    comparada: false,
  };
}

const noProcede = (estado: Estado, texto: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', texto, piezas: [] }],
});

/** Un paso que cuenta una sola cosa y señala todas las piezas que se ven distintas. */
function paso(antes: Estado, estado: Estado, tipo: Suceso['tipo'], texto: string): Paso {
  const ids = [...new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)])];
  const cambiadas = ids.filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  // Detrás de unos puntos suspensivos no va otro punto.
  return { estado, sucesos: [{ tipo, texto: texto.replaceAll('….', '…'), piezas: cambiadas }] };
}

const conSigno = (valor: Racional): string => (valor.n < 0n ? `(${decimal(valor)})` : decimal(valor));

const FORMULAS: Readonly<Record<Exclude<Operacion, 'resta'>, string>> = {
  cuadrado: 'b · b',
  'cuatro-a': '4 · a',
  producto: '4a · c',
};

function contarProducto(estado: Estado, cual: Exclude<Operacion, 'resta'>, guardado: Racional): string {
  const [uno, otro] = operandosDe(estado, cual);
  const exacto = sinRedondear(estado, cual);
  const cabe = comparar(exacto, guardado) === 0;
  return `El producto ${FORMULAS[cual]} es ${decimal(uno)} · ${conSigno(otro)} = ${decimal(exacto)}, ${cabe ? 'y cabe entero' : `y se guarda como ${decimal(guardado)}`}.`;
}

function contarResta(estado: Estado, guardado: Racional): string {
  const [cuadrado, producto] = operandosDe(estado, 'resta');
  const da = decimal(guardado);
  if (producto.n < 0n) return `Los signos son distintos, así que las magnitudes se suman y da ${da}.`;
  if (guardado.n === 0n && comparar(cuadrado, producto) === 0) {
    return 'Los dos productos se han guardado iguales. Al restarlos no queda nada.';
  }
  return lugaresIguales(estado).length === 0
    ? `La resta da ${da}.`
    : `Los dos productos empiezan igual. Al restarlos, las cifras que coinciden se anulan y queda ${da}.`;
}

function contarComparacion(estado: Estado): string {
  const guardado = guardadoDe(estado, 'resta');
  const redondea = guardado !== null && comparar(guardado, sinRedondear(estado, 'resta')) !== 0;
  const laResta = redondea ? 'La resta también ha tenido que redondear.' : 'La resta no ha redondeado nada.';
  const exacto = exactoDe(estado);
  const error = errorFinal(estado);
  const eran = `${laResta} Lo exacto era ${decimal(exacto)}`;
  if (error.n === 0n) return `${eran} y no hay ningún error.`;
  if (exacto.n === 0n) return `${eran}, así que todo lo que ha salido es error.`;
  return `${eran}, así que el error es ${decimal(error)} y equivale al ${porcentaje(error, exacto)} del resultado.`;
}

function avanzar(antes: Estado): Paso {
  const cual = operacionQueToca(antes);
  if (cual === undefined) {
    if (antes.comparada) {
      return noProcede(antes, 'La cuenta está hecha. Cambia algún número y vuelve a empezar.');
    }
    return paso(antes, { ...antes, comparada: true }, 'compara', contarComparacion(antes));
  }
  const estado = operar(antes, cual);
  const guardado = guardadoDe(estado, cual) ?? sinRedondear(antes, cual);
  const texto = cual === 'resta' ? contarResta(estado, guardado) : contarProducto(estado, cual, guardado);
  return paso(antes, estado, 'opera', texto);
}

function escribir(antes: Estado, dato: Dato, texto: string): Paso {
  const valor = deTexto(texto);
  if (valor === null) {
    return noProcede(antes, 'Eso no se puede leer como un número. Escríbelo con cifras, como 1,22.');
  }
  const estado: Estado = {
    ...antes,
    escritos: { ...antes.escritos, [dato]: clave(valor) },
    guardados: {},
    comparada: false,
  };
  const guardado = datoDe(estado, dato);
  const porQue =
    comparar(guardado, valor) === 0
      ? ''
      : `, porque ${decimal(valor)} no cabe en ${enLetras(estado.cifras)} cifras`;
  return paso(
    antes,
    estado,
    'cambia',
    `Ahora ${dato} es ${decimal(guardado)}${porQue}. Falta hacer la cuenta.`,
  );
}

function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'avanzar':
      return avanzar(estado);
    case 'escribir':
      return escribir(estado, accion.dato, accion.texto);
    case 'cifras': {
      const { cuantas } = accion;
      if (!cabeLaPrecision(cuantas)) {
        return noProcede(
          estado,
          `La máquina puede guardar entre ${String(MENOS_CIFRAS)} y ${String(MAS_CIFRAS)} cifras.`,
        );
      }
      const nuevo: Estado = { ...estado, cifras: cuantas, guardados: {}, comparada: false };
      return paso(
        estado,
        nuevo,
        'cambia',
        `Ahora la máquina guarda ${enLetras(cuantas)} cifras. Falta hacer la cuenta.`,
      );
    }
  }
}

const LO_QUE_TOCA: Readonly<Record<Operacion, string>> = {
  cuadrado: 'Calcular b · b',
  'cuatro-a': 'Calcular 4 · a',
  producto: 'Multiplicarlo por c',
  resta: 'Restar los dos productos',
};

function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'avanzar': {
      const cual = operacionQueToca(estado);
      if (cual !== undefined) return LO_QUE_TOCA[cual];
      return estado.comparada ? 'Seguir' : 'Compararlo con lo exacto';
    }
    case 'escribir': {
      const texto = accion.texto.trim();
      return `Cambiar ${accion.dato}${texto === '' ? '' : ` por ${texto}`}`;
    }
    case 'cifras':
      return `Hacer la cuenta con ${String(accion.cuantas)} cifras`;
  }
}

/** Las operaciones hechas, con lo que han guardado y lo que daban sin redondear. */
const hechas = (estado: Estado): readonly { readonly guardado: Racional; readonly exacto: Racional }[] =>
  OPERACIONES.flatMap((cual) => {
    const guardado = guardadoDe(estado, cual);
    return guardado === null ? [] : [{ guardado, exacto: sinRedondear(estado, cual) }];
  });

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cancelacion',
  iniciar,
  reducir,
  siguiente: ({ comparada }) => (comparada ? null : { tipo: 'avanzar' }),
  describir,
  narrar: ({ texto, piezas: tocadas }) => (tocadas.length === 0 ? { texto } : { texto, piezas: tocadas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'todo lo guardado cabe en las cifras de la máquina',
      seCumple: ({ guardados, cifras }) =>
        Object.values(guardados)
          .map(deClave)
          .every((valor) => comparar(redondearDecimal(valor, cifras), valor) === 0),
    },
    {
      nombre: 'cada operación se equivoca como mucho en media ulp',
      seCumple: (estado) =>
        hechas(estado).every(
          ({ guardado, exacto }) =>
            comparar(
              absoluto(restar(guardado, exacto)),
              multiplicar(maximoErrorRelativo(estado.cifras), absoluto(exacto)),
            ) <= 0,
        ),
    },
    {
      nombre: 'si un producto no pasa del doble del otro, la resta no redondea',
      seCumple: (estado) => {
        const guardado = guardadoDe(estado, 'resta');
        return (
          guardado === null ||
          !seParecen(...operandosDe(estado, 'resta')) ||
          comparar(guardado, sinRedondear(estado, 'resta')) === 0
        );
      },
    },
  ],
};
