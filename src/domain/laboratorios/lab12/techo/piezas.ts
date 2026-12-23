/**
 * Las piezas de la mesa `techo`.
 *
 *   programa            lo que hay puesto, y dentro un mando por cada cosa que se puede cambiar
 *   mando-cuentas       …y los demás, con el nombre de su campo
 *   techo-memoria       el techo que pone cada parte de la GPU: techo-l2, techo-l1, techo-unidades
 *   grafico             los puntos de todos los programas que han corrido
 *   punto-<programa>    uno de ellos
 */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { caudal, decimal, operaciones, porcentaje } from '../comun/cifras.ts';
import { gastoDe } from './programa.ts';
import type { Programa } from './programa.ts';
import { caudalDeMemoria, freno, gflopsDe, usoDe } from './punto.ts';
import type { Maquina, Punto } from './punto.ts';
import { RECURSOS, caudalDe, pideA, techosDe } from './tejados.ts';
import type { Recurso } from './tejados.ts';
import { EL_DEL, idDelPunto, titulo } from './textos.ts';
import type { Mando } from './textos.ts';

interface Vista {
  readonly programa: Programa;
  readonly rastro: readonly Punto[];
  readonly corrido: boolean;
}

/** Lo que se ha visto en la GPU. */
const medida = (nombre: string, valor: string, matiz: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz,
});
/** Lo que sale de contar en el código de un programa. */
const calculada = (nombre: string, valor: string, matiz: string): Cifra => ({
  nombre,
  valor,
  categoria: 'ilustracion',
  matiz,
});

/** Los mandos que usa cada programa. */
export const MANDOS: Readonly<Record<Programa['nombre'], readonly Mando[]>> = {
  copia: ['nombre'],
  escalar: ['nombre'],
  'matriz-vector': ['nombre'],
  'matriz-matriz': ['nombre', 'tesela', 'orden'],
  cuentas: ['nombre', 'cuentas', 'operacion', 'precision', 'sitio'],
};

const conDecimales = (valor: number): string =>
  Number.isInteger(valor) ? decimal(valor, 0) : decimal(valor, valor < 1 ? 2 : 1);

export function raices(): readonly IdPieza[] {
  return ['programa', ...RECURSOS.map((recurso) => `techo-${recurso}`), 'grafico'];
}

function elPrograma({ programa, corrido, rastro }: Vista): PiezaViva {
  const { flop, memoria, l2, l1 } = gastoDe(programa);
  const ultimo = rastro.at(-1);
  const de = (nombre: string, bytes: number): readonly Cifra[] =>
    bytes === 0 || flop === 0
      ? []
      : [calculada(nombre, conDecimales(flop / bytes), 'calculado leyendo el código')];
  return {
    id: 'programa',
    padre: null,
    nombre: 'El programa',
    valor: titulo(programa),
    explicacion:
      'Lo que ejecuta la GPU. Cada programa pide unos bytes y hace unas operaciones con ellos. Lo que decide contra qué techo choca es cuántas operaciones hace con cada byte.',
    cifras: [
      ...de('FLOP por byte de la memoria', memoria),
      ...de('FLOP por byte de la L2', l2),
      ...de('FLOP por byte de la L1', l1),
    ],
    partes: MANDOS[programa.nombre].map((mando) => `mando-${mando}`),
    relaciones:
      corrido && ultimo !== undefined
        ? [
            {
              tipo: 'espera',
              hacia: `techo-${freno(ultimo)}`,
              explicacion: 'Es el techo contra el que choca. Subir los demás no lo haría ir más deprisa.',
            },
          ]
        : [],
  };
}

const ORDENES: Readonly<Record<Programa['orden'], string>> = {
  disperso: 'Teselas sueltas',
  filas: 'Teselas de una fila',
  cuadro: 'Cuadros de 6 × 6',
};

function elMando({ programa }: Vista, mando: Mando): PiezaViva {
  const { nombre, valor, explicacion } = {
    nombre: {
      nombre: 'Qué programa',
      valor: titulo(programa),
      explicacion:
        'Cuatro programas de verdad y uno a medida, `cuentas`, que hace con cada número tantas operaciones como se quiera.',
    },
    cuentas: {
      nombre: 'Instrucciones con cada número',
      valor: String(programa.cuentas),
      explicacion:
        'Hacer más cosas con el mismo dato es más trabajo sin traer nada nuevo. Mientras mande la memoria, no cuesta tiempo.',
    },
    operacion: {
      nombre: 'Instrucción',
      valor: programa.operacion === 'fma' ? 'FMA' : 'Suma',
      explicacion:
        'Una FMA multiplica y suma en una sola instrucción. En la RTX 4070 Laptop salen las mismas por ciclo que sumas, así que un programa que solo suma se queda en la mitad de lo que podrían hacer las unidades.',
    },
    precision: {
      nombre: 'Tipo de los números',
      valor: `\`${programa.precision}\``,
      explicacion:
        'Un `double` ocupa el doble que un `float`, y en esta tarjeta hay 64 veces menos unidades para él.',
    },
    sitio: {
      nombre: 'Dónde caben los datos',
      valor: { l1: 'En la L1', l2: 'En la L2', memoria: 'Solo en la memoria' }[programa.sitio],
      explicacion:
        'Un programa que vuelve sobre los mismos datos los encuentra en la caché más pequeña en la que quepan. Cada una da muchos más bytes por segundo que la siguiente.',
    },
    tesela: {
      nombre: 'Lado de la tesela',
      valor: String(programa.tesela),
      explicacion:
        'La parte del resultado que calcula cada bloque de hilos. Con el doble de lado hay cuatro veces más resultados y hacen falta solo el doble de datos.',
    },
    orden: {
      nombre: 'Qué teselas van a la vez',
      valor: ORDENES[programa.orden],
      explicacion:
        'Dos teselas de la misma fila necesitan los mismos datos de A. Si se calculan a la vez, esos datos se leen de la memoria una vez y la segunda los encuentra en la L2. En un SM caben 6 teselas de 16 o de 32, 4 de las de 64 y 2 de las de 128.',
    },
  }[mando];
  return {
    id: `mando-${mando}`,
    padre: 'programa',
    nombre,
    valor,
    explicacion,
    partes: [],
    relaciones: [],
  };
}

const QUE_ES: Readonly<Record<Recurso, { readonly nombre: string; readonly explicacion: string }>> = {
  memoria: {
    nombre: 'El techo de la memoria',
    explicacion:
      'La memoria de la tarjeta da un número fijo de bytes por segundo. Con cada byte el programa hace unas cuantas operaciones, y de ahí sale lo más deprisa que puede ir. Hacer el doble de operaciones con cada byte lo sube al doble.',
  },
  l2: {
    nombre: 'El techo de la L2',
    explicacion:
      'La caché que comparten todos los SM. En esta tarjeta guarda hasta 32 MiB y da más de seis veces los bytes por segundo de la memoria.',
  },
  l1: {
    nombre: 'El techo de la L1',
    explicacion:
      'La memoria que hay dentro de cada SM, que hace de caché L1 y de memoria compartida. De ella salen los datos que se cargan en los registros. Si cada lectura trae 4 bytes a cada hilo, da la mitad que si trae 8 o 16.',
  },
  unidades: {
    nombre: 'El techo de las unidades',
    explicacion:
      'Las unidades que suman y multiplican: 128 en cada uno de los 36 SM para los `float`. No depende de cuántos bytes hagan falta, y por eso en el gráfico es plano. Lo baja usar solo sumas o números `double`.',
  },
};

function unTecho(vista: Vista, recurso: Recurso, { tejados, momento }: Maquina): PiezaViva {
  const gasto = gastoDe(vista.programa);
  const da = caudalDe(tejados, momento, recurso, gasto);
  const pide = pideA(gasto, recurso);
  const ultimo = vista.corrido ? vista.rastro.at(-1) : undefined;
  const techos = techosDe(gasto, tejados, momento);
  const [masBajo] = techos;
  const valor = ((): string => {
    if (pide === 0) return 'Este programa no lo usa';
    if (gasto.flop === 0) return caudal(da);
    return operaciones((gasto.flop * da) / pide);
  })();
  return {
    id: `techo-${recurso}`,
    padre: null,
    ...QUE_ES[recurso],
    valor,
    cifras: [
      medida('Da como mucho', recurso === 'unidades' ? operaciones(da) : caudal(da), 'medido'),
      ...(ultimo === undefined || pide === 0
        ? []
        : [
            calculada(
              'Trabaja',
              `${porcentaje(usoDe(ultimo, recurso))} del tiempo`,
              'calculado con lo que ha tardado y lo que le pide',
            ),
          ]),
    ],
    partes: [],
    relaciones:
      masBajo?.recurso === recurso
        ? [{ tipo: 'controla', hacia: 'programa', explicacion: 'Es el más bajo de sus techos.' }]
        : [],
  };
}

function elGrafico({ rastro }: Vista): PiezaViva {
  return {
    id: 'grafico',
    padre: null,
    nombre: 'El tejado',
    ingles: 'roofline',
    valor: rastro.length === 1 ? '1 programa' : `${String(rastro.length)} programas`,
    explicacion:
      'A lo ancho, las operaciones que hace cada programa por byte. A lo alto, las que hace por segundo. Las vertientes son las memorias y lo llano son las unidades. Ningún programa puede estar por encima.',
    partes: rastro.map(({ programa }) => idDelPunto(programa)),
    relaciones: [],
  };
}

function unPunto({ rastro }: Vista, id: IdPieza): PiezaViva | null {
  const punto = rastro.find(({ programa }) => idDelPunto(programa) === id);
  if (punto === undefined) return null;
  const suyo = freno(punto);
  const memoria = caudalDeMemoria(punto);
  return {
    id,
    padre: 'grafico',
    nombre: titulo(punto.programa),
    valor: punto.gasto.flop === 0 ? caudal(memoria) : operaciones(gflopsDe(punto)),
    explicacion: `Se ha medido lo que tarda en la GPU. Las operaciones que hace están contadas en su código. Lo frena ${EL_DEL[suyo]}.`,
    cifras: [
      calculada(
        'Del techo más bajo',
        porcentaje(usoDe(punto, suyo)),
        'el tiempo está medido, en la mejor repetición; lo que pide el programa, calculado',
      ),
      ...(memoria > 0 && punto.gasto.flop > 0
        ? [calculada('Lee de la memoria', caudal(memoria), 'con los bytes calculados y el tiempo medido')]
        : []),
    ],
    partes: [],
    relaciones: [
      {
        tipo: 'espera',
        hacia: `techo-${suyo}`,
        explicacion: 'El recurso que no da más de sí mientras corre este programa.',
      },
    ],
  };
}

export function examinar(vista: Vista, id: IdPieza, maquina: Maquina): PiezaViva | null {
  if (id === 'programa') return elPrograma(vista);
  if (id === 'grafico') return elGrafico(vista);
  const recurso = RECURSOS.find((uno) => `techo-${uno}` === id);
  if (recurso !== undefined) return unTecho(vista, recurso, maquina);
  const mando = MANDOS[vista.programa.nombre].find((uno) => `mando-${uno}` === id);
  return mando === undefined ? unPunto(vista, id) : elMando(vista, mando);
}
