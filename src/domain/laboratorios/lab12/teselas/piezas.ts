/**
 * Las piezas de la mesa `teselas`.
 *
 *   programa            los bucles, y dentro uno por cada `for` (bucle-0 es el de fuera) y los mandos
 *   mesa, mesa-grande   dónde se trabaja, con lo que hay encima
 *   matriz-a            una matriz en el estante, y dentro sus trozos de 4 × 4: matriz-a/0-1
 *   resumen             lo que se sabe de la consulta que se está haciendo, si la atención no guarda los parecidos
 *   cota                el mínimo de viajes de un producto de matrices
 *   grafico             los programas acabados, cada uno en su sitio: vuelta-<programa>
 */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { bytes, caudal, decimal, operaciones } from '../comun/cifras.ts';
import { sobreLaMarcha } from './atencion.ts';
import { minimoDeTraidos } from './cota.ts';
import { claveDe } from './montaje.ts';
import type { Acabado, Montaje, Tarjeta } from './montaje.ts';
import { buclesDe, flopDe, porDondeVa, vueltasDe } from './programa.ts';
import type { Bucle } from './programa.ts';
import { QUE_RECORRE, enLetras, entero, idDeMatriz, laQuieta, titulo, variable, viajesDe } from './textos.ts';
import { matricesDe } from './toques.ts';
import type { Matriz } from './toques.ts';
import { MATRICES, cuantos, numeroDe } from './viajes.ts';
import type { Numero, Trabajo } from './viajes.ts';

interface Vista extends Montaje {
  readonly trabajo: Trabajo;
  readonly rastro: readonly Acabado[];
}

/** Bytes de un `float`, que es lo que ocupa cada número en la GPU del libro. */
const FLOAT = 4;

/** Lado de los trozos en que se reparte cada matriz para poder mirarla. */
const TROZO = 4;

const cifra = (nombre: string, valor: string, matiz?: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  ...(matiz === undefined ? {} : { matiz }),
});

const seGuarda = ({ programa }: Montaje): boolean =>
  programa.que === 'producto' || programa.manera === 'guardada';

export const raices = (vista: Vista): readonly IdPieza[] => [
  'programa',
  'mesa',
  ...(vista.sitios.length > 1 ? ['mesa-grande'] : []),
  ...matricesDe(vista.programa).map(({ matriz }) => idDeMatriz(matriz)),
  ...(vista.programa.que === 'producto' ? ['cota'] : []),
  ...(seGuarda(vista) ? [] : ['resumen']),
  'grafico',
];

const MANDOS = {
  producto: ['orden', 'tesela', 'grande'],
  guardada: ['manera', 'tesela', 'posiciones'],
  'sin-guardar': ['manera', 'tesela', 'posiciones'],
} as const;

const DE_LA_MESA = ['sitio', 'sitio-grande'] as const;

type Mando = (typeof MANDOS)[keyof typeof MANDOS][number] | (typeof DE_LA_MESA)[number];

const mandosDe = ({ programa }: Montaje): readonly Mando[] =>
  MANDOS[programa.que === 'producto' ? 'producto' : programa.manera];

function elPrograma(vista: Vista): PiezaViva {
  const { programa, trabajo } = vista;
  const total = vueltasDe(programa);
  return {
    id: 'programa',
    padre: null,
    nombre: 'El programa',
    valor: titulo(programa),
    explicacion:
      programa.que === 'producto'
        ? 'Los bucles que multiplican A por B y dejan el resultado en C. El orden y las teselas no cambian ninguna cuenta. Cambian cuándo se hace cada una, y con eso, cuántas veces hay que volver al estante.'
        : 'Cada consulta se compara con todas las claves. De los parecidos salen unos pesos que suman uno, y con ellos se hace la media de los valores.',
    cifras: [
      cifra(
        programa.que === 'producto' ? 'Cuentas hechas' : 'Vueltas hechas',
        `${entero(trabajo.hechas)} de ${entero(total)}`,
      ),
    ],
    partes: [
      ...buclesDe(programa).map((_, n) => `bucle-${String(n)}`),
      ...mandosDe(vista).map((mando) => `mando-${mando}`),
    ],
    relaciones: [
      { tipo: 'necesita', hacia: 'mesa', explicacion: 'Solo puede hacer cuentas con lo que hay en ella.' },
    ],
  };
}

const QUE_SALTA: Readonly<Record<Bucle['recorre'], string>> = {
  numero: 'Va de uno en uno.',
  tesela: 'Salta de tesela en tesela.',
  'tesela-grande': 'Salta de tesela grande en tesela grande.',
};

const PASADAS = ['calcular los parecidos', 'la softmax', 'sumar los valores'] as const;

function elBucle({ programa, trabajo }: Vista, n: number): PiezaViva | null {
  const bucles = buclesDe(programa);
  const bucle = bucles[n];
  if (bucle === undefined) return null;
  const sitio = porDondeVa(bucles, trabajo.hechas)[n] ?? 0;
  const { eje, paso, vueltas, recorre } = bucle;
  const dePasadas = programa.que === 'atencion' && eje === 'k';
  const deLaAtencion = eje === 'i' ? 'las consultas' : 'las claves, con sus valores';
  return {
    id: `bucle-${String(n)}`,
    padre: 'programa',
    nombre: dePasadas ? 'Las tres pasadas' : `El bucle \`${variable(bucle)}\``,
    valor: dePasadas ? (PASADAS[sitio] ?? '') : `\`${variable(bucle)} = ${String(sitio * paso)}\``,
    explicacion: dePasadas
      ? 'Primero se llena la matriz de parecidos, después se le pasa la softmax y al final se usa. Cada pasada la recorre entera.'
      : `Recorre ${programa.que === 'producto' ? QUE_RECORRE[eje] : deLaAtencion}. ${QUE_SALTA[recorre]}`,
    cifras: [cifra('Vueltas', entero(vueltas))],
    partes: [],
    relaciones:
      n + 1 < bucles.length
        ? [
            {
              tipo: 'controla',
              hacia: `bucle-${String(n + 1)}`,
              explicacion: 'Por cada vuelta suya, el de dentro las da todas.',
            },
          ]
        : [],
  };
}

function elMando(vista: Vista, mando: Mando): PiezaViva {
  const { programa, sitios } = vista;
  const comun = { id: `mando-${mando}`, partes: [], relaciones: [] };
  const suyo = ((): { nombre: string; valor: string; explicacion: string } => {
    switch (mando) {
      case 'orden':
        return {
          nombre: 'El orden de los bucles',
          valor: programa.que === 'producto' ? enLetras(programa.orden) : '',
          explicacion:
            'Hay seis, y los seis dan el mismo resultado. Mientras gira el último, una de las tres matrices no cambia de sitio. Si su tesela cabe en la mesa, conviene que sea C, porque sus números van y vuelven. Si no cabe, C es la peor. Las bibliotecas de una CPU dejan quieta la de A: con C, cada número se lee y se escribe en la L2, y esa ida y vuelta les cuesta más.',
        };
      case 'tesela':
        return {
          nombre: 'El lado de la tesela',
          valor: programa.tesela === 1 ? 'Sin trocear' : entero(programa.tesela),
          explicacion:
            'Con el doble de lado, los mismos números sirven para el doble de cuentas. Eso vale mientras quepan en la mesa la tesela que se queda quieta y lo que hace falta de las otras.',
        };
      case 'grande':
        return {
          nombre: 'El lado de la tesela grande',
          valor: programa.que === 'producto' && programa.grande > 0 ? entero(programa.grande) : 'No hay',
          explicacion:
            'Con dos mesas hacen falta dos tamaños. La tesela grande se queda en la mesa grande, y dentro de ella se trabaja con la pequeña.',
        };
      case 'manera':
        return {
          nombre: 'Qué se hace con los parecidos',
          valor: seGuarda(vista) ? 'Se guardan todos' : 'No se guardan',
          explicacion:
            'Hay uno por cada pareja de consulta y clave. Se pueden escribir todos antes de usarlos, o gastar cada uno en cuanto se calcula.',
        };
      case 'posiciones':
        return {
          nombre: 'Cuántas posiciones hay',
          valor: programa.que === 'atencion' ? entero(programa.posiciones) : '',
          explicacion:
            'En un modelo de lenguaje es el largo del texto. Con el doble de posiciones hay cuatro veces más parecidos.',
        };
      case 'sitio':
        return {
          nombre: 'Cuánto cabe en la mesa',
          valor: `${entero(sitios[0] ?? 0)} números`,
          explicacion:
            'En la GPU, hace de mesa la memoria compartida de un SM. Tiene un tamaño fijo, y aquí se puede cambiar para ver qué pasa.',
        };
      case 'sitio-grande':
        return {
          nombre: 'Cuánto cabe en la mesa grande',
          valor: sitios[1] === undefined ? 'No hay' : `${entero(sitios[1])} números`,
          explicacion:
            'Un segundo sitio entre la mesa y el estante, más grande y más lejos. En la GPU hace de mesa grande la caché L2.',
        };
    }
  })();
  const deLaMesa = DE_LA_MESA.some((uno) => uno === mando);
  return { ...comun, padre: deLaMesa ? 'mesa' : 'programa', ...suyo };
}

function unaMesa({ sitios, trabajo, programa }: Vista, n: number): PiezaViva | null {
  const [caben, mesa] = [sitios[n], trabajo.mesas[n]];
  if (caben === undefined || mesa === undefined) return null;
  const { dentro } = mesa;
  const cambiados = dentro.filter(({ cambiado }) => cambiado).length;
  const deCada = matricesDe(programa).flatMap(({ matriz }) => {
    const suyos = dentro.filter(({ clave }) => numeroDe(clave).matriz === matriz).length;
    return suyos === 0 ? [] : [cifra(`De ${matriz}`, entero(suyos))];
  });
  return {
    id: n === 0 ? 'mesa' : 'mesa-grande',
    padre: null,
    nombre: n === 0 ? 'La mesa' : 'La mesa grande',
    valor: `${entero(dentro.length)} de ${entero(caben)} sitios ocupados`,
    explicacion:
      n === 0
        ? 'El único sitio donde se pueden hacer cuentas. Cuando está llena y hace falta un número más, sale el que lleva más tiempo sin usarse.'
        : 'Guarda lo que no cabe en la pequeña, para no tener que ir hasta el estante.',
    cifras: [
      ...deCada,
      cifra('Han cambiado y hay que devolverlos', entero(cambiados)),
      cifra('Han llegado', entero(cuantos(mesa.viajes.traidos))),
      cifra('Han vuelto', entero(cuantos(mesa.viajes.devueltos))),
    ],
    partes: n === 0 ? DE_LA_MESA.map((mando) => `mando-${mando}`) : [],
    relaciones:
      n === 0 && sitios.length > 1
        ? [
            {
              tipo: 'necesita',
              hacia: 'mesa-grande',
              explicacion: 'Lo que le falta lo busca primero allí.',
            },
          ]
        : [],
  };
}

const QUE_ES: Readonly<Record<Matriz, { readonly nombre: string; readonly explicacion: string }>> = {
  A: { nombre: 'La matriz A', explicacion: 'La primera de las dos que se multiplican. Solo se lee.' },
  B: { nombre: 'La matriz B', explicacion: 'La segunda de las dos que se multiplican. Solo se lee.' },
  C: {
    nombre: 'La matriz C',
    explicacion:
      'El resultado. Cada número se cambia muchas veces, y por cada viaje de ida hace otro de vuelta.',
  },
  Q: { nombre: 'Las consultas', explicacion: 'Una fila por posición: lo que busca cada una.' },
  K: { nombre: 'Las claves', explicacion: 'Una fila por posición: con lo que se compara cada consulta.' },
  V: {
    nombre: 'Los valores',
    explicacion: 'Una fila por posición: lo que aporta cada una si su clave se parece a la consulta.',
  },
  S: {
    nombre: 'La matriz de parecidos',
    explicacion:
      'Un número por cada pareja de consulta y clave. Crece con el cuadrado de las posiciones y no forma parte del resultado: se escribe para usarla una vez y tirarla.',
  },
  R: {
    nombre: 'Lo que se sabe de cada consulta',
    explicacion:
      'El mayor parecido que ha salido y la suma de las exponenciales. Con esos dos números se puede hacer la softmax sin tener la fila delante.',
  },
  O: { nombre: 'La salida', explicacion: 'Una fila por posición: la media de los valores, con sus pesos.' },
};

const trozoDe = ({ matriz, fila, columna }: Numero): string =>
  `${matriz}${String(Math.floor(fila / TROZO))}-${String(Math.floor(columna / TROZO))}`;

const cuantosTrozos = (lado: number): number => Math.ceil(lado / TROZO);

/** Cuántos números de un trozo están en la mesa, y cuántos de esos han cambiado allí. */
interface Copiados {
  readonly hay: number;
  readonly cambiados: number;
}

const NINGUNO: Copiados = { hay: 0, cambiados: 0 };
const yaContados = new WeakMap<Trabajo, ReadonlyMap<string, Copiados>>();

/** Los de todos los trozos, contados de una vez: se pregunta por cada trozo en cada paso. */
function copiadosPorTrozo(trabajo: Trabajo): ReadonlyMap<string, Copiados> {
  const contados = yaContados.get(trabajo);
  if (contados !== undefined) return contados;
  const porTrozo = new Map<string, Copiados>();
  for (const { clave, cambiado } of trabajo.mesas[0]?.dentro ?? []) {
    const trozo = trozoDe(numeroDe(clave));
    const { hay, cambiados } = porTrozo.get(trozo) ?? NINGUNO;
    porTrozo.set(trozo, { hay: hay + 1, cambiados: cambiados + (cambiado ? 1 : 0) });
  }
  yaContados.set(trabajo, porTrozo);
  return porTrozo;
}

function unaMatriz({ programa, trabajo }: Vista, matriz: Matriz): PiezaViva | null {
  const suya = matricesDe(programa).find((una) => una.matriz === matriz);
  if (suya === undefined) return null;
  const { filas, columnas } = suya;
  const n = MATRICES.indexOf(matriz);
  const viajes = trabajo.mesas.at(-1)?.viajes;
  const [traidos, devueltos] = [viajes?.traidos[n] ?? 0, viajes?.devueltos[n] ?? 0];
  return {
    id: idDeMatriz(matriz),
    padre: null,
    ...QUE_ES[matriz],
    valor: `${entero(filas)} × ${entero(columnas)}, ${entero(filas * columnas)} números`,
    cifras: [
      cifra('Han salido del estante', entero(traidos)),
      cifra('Han vuelto', entero(devueltos)),
      cifra('Veces que ha salido cada número', decimal(traidos / (filas * columnas), 1), 'de media'),
    ],
    partes: Array.from({ length: cuantosTrozos(filas) }, (_, fila) =>
      Array.from(
        { length: cuantosTrozos(columnas) },
        (__, columna) => `${idDeMatriz(matriz)}/${String(fila)}-${String(columna)}`,
      ),
    ).flat(),
    relaciones:
      programa.que === 'producto' && laQuieta(programa) === matriz
        ? [
            {
              tipo: 'espera',
              hacia: 'bucle-2',
              explicacion: 'Es la que se queda quieta mientras gira el último de los bucles de fuera.',
            },
          ]
        : [],
  };
}

function unTrozo(
  { programa, trabajo }: Vista,
  matriz: Matriz,
  fila: number,
  columna: number,
): PiezaViva | null {
  const suya = matricesDe(programa).find((una) => una.matriz === matriz);
  if (suya === undefined || fila >= cuantosTrozos(suya.filas) || columna >= cuantosTrozos(suya.columnas)) {
    return null;
  }
  const [filas, columnas] = [
    Math.min(TROZO, suya.filas - fila * TROZO),
    Math.min(TROZO, suya.columnas - columna * TROZO),
  ];
  const aqui = trozoDe({ matriz, fila: fila * TROZO, columna: columna * TROZO });
  const { hay, cambiados } = copiadosPorTrozo(trabajo).get(aqui) ?? NINGUNO;
  const hasta = (primero: number, son: number): string => `${String(primero)} a ${String(primero + son - 1)}`;
  return {
    id: `${idDeMatriz(matriz)}/${String(fila)}-${String(columna)}`,
    padre: idDeMatriz(matriz),
    nombre: `${matriz}, filas ${hasta(fila * TROZO, filas)} y columnas ${hasta(columna * TROZO, columnas)}`,
    valor: `${entero(hay)} de ${entero(filas * columnas)} en la mesa`,
    explicacion:
      'Un trozo de la matriz tal como está en el estante. Los números que están en la mesa son una copia, y si allí cambian, esta se queda vieja hasta que vuelvan.',
    cifras: [cifra('Han cambiado en la mesa', entero(cambiados))],
    partes: [],
    relaciones:
      hay > 0 ? [{ tipo: 'alimenta', hacia: 'mesa', explicacion: 'Algunos de sus números están allí.' }] : [],
  };
}

function elResumen({ programa, trabajo }: Vista): PiezaViva | null {
  if (programa.que === 'producto' || programa.manera === 'guardada') return null;
  const { ultima } = sobreLaMarcha(programa, trabajo.hechas);
  const numero = (valor: number): string => decimal(valor, 3);
  const comun = {
    id: 'resumen',
    padre: null,
    nombre: 'La softmax, sobre la marcha',
    explicacion:
      'Una softmax divide cada exponencial entre la suma de todas, y antes les resta el mayor. Si llega uno mayor que el de antes, lo sumado se multiplica por una sola exponencial y queda como si se hubiera restado ese desde el principio.',
    partes: [],
    relaciones: [
      { tipo: 'describe', hacia: idDeMatriz('R'), explicacion: 'Es la fila de la última consulta.' },
    ] as const,
  };
  if (ultima === null) return { ...comun, valor: 'Aún no ha llegado ningún parecido', cifras: [] };
  const { letras, parecido, antes, despues } = ultima;
  const encoge = Math.exp(antes.mayor - despues.mayor);
  return {
    ...comun,
    valor: `Consulta ${String(letras.i)}, clave ${String(letras.j)}`,
    cifras: [
      cifra('Parecido', numero(parecido)),
      cifra('El mayor hasta ahora', numero(despues.mayor)),
      ...(antes.mayor < despues.mayor && antes.suma > 0
        ? [cifra('Lo sumado se ha multiplicado por', numero(encoge))]
        : []),
      cifra('Suma', numero(despues.suma)),
    ],
  };
}

function laCota({ programa, sitios }: Vista): PiezaViva | null {
  if (programa.que === 'atencion') return null;
  const caben = cuantos(sitios);
  const minimo = minimoDeTraidos(programa.lado, caben);
  return {
    id: 'cota',
    padre: null,
    nombre: 'El mínimo de viajes',
    ingles: 'lower bound',
    valor: `Al menos ${entero(Math.ceil(minimo))} números traídos`,
    explicacion: `Una línea que no puede cruzar ningún orden de los bucles. Se mira el trabajo por ratos en los que se traen ${entero(2 * caben)} números. Con los ${entero(caben)} que ya hubiera, en un rato pasan por la mesa ${entero(3 * caben)} como mucho, y con ellos no se pueden hacer más de ${entero(Math.floor(caben * Math.sqrt(caben)))} cuentas. De ahí sale cuántos ratos hacen falta.`,
    cifras: [cifra('Cuentas del programa', entero(programa.lado ** 3))],
    partes: [],
    relaciones: [
      { tipo: 'controla', hacia: 'grafico', explicacion: 'Ningún punto puede quedar por debajo.' },
    ],
  };
}

const idDe = (acabado: Montaje): IdPieza => `vuelta-${claveDe(acabado)}`;

function elGrafico({ rastro }: Vista): PiezaViva {
  return {
    id: 'grafico',
    padre: null,
    nombre: 'Los programas que han acabado',
    valor: rastro.length === 1 ? '1 programa' : `${entero(rastro.length)} programas`,
    explicacion:
      'A lo ancho, el lado de la tesela. A lo alto, los viajes que ha hecho cada programa entre el estante y la mesa.',
    partes: rastro.map(idDe),
    relaciones: [],
  };
}

function unAcabado({ rastro }: Vista, id: IdPieza, { memoria, unidades }: Tarjeta): PiezaViva | null {
  const acabado = rastro.find((uno) => idDe(uno) === id);
  if (acabado === undefined) return null;
  const { programa, sitios } = acabado;
  const viajes = viajesDe(acabado);
  const porByte = flopDe(programa) / (viajes * FLOAT);
  const guardada = programa.que === 'atencion' && programa.manera === 'guardada';
  return {
    id,
    padre: 'grafico',
    nombre: titulo(programa),
    valor: `${entero(viajes)} viajes`,
    explicacion:
      'Con cada viaje se hacen unas cuantas operaciones. Repartidas entre los bytes que se mueven, son el sitio que le toca en la lámina del tejado.',
    cifras: [
      cifra('Cabían en la mesa', sitios.map(entero).join(' y ')),
      cifra('Traídos', entero(acabado.traidos.at(-1) ?? 0)),
      cifra('Devueltos', entero(acabado.devueltos.at(-1) ?? 0)),
      cifra(
        'FLOP por byte',
        decimal(porByte, 2),
        ...(programa.que === 'atencion' ? ['sin contar las exponenciales de la softmax'] : []),
      ),
      cifra(
        'Techo de la memoria con esos FLOP por byte',
        operaciones(Math.min(unidades, porByte * memoria)),
        `si los viajes fueran a la memoria de la RTX 4070 Laptop, que da ${caudal(memoria)}`,
      ),
      ...(guardada
        ? [cifra('Ocupa en el estante la matriz de parecidos', bytes(programa.posiciones ** 2 * FLOAT))]
        : []),
    ],
    partes: [],
    relaciones: [],
  };
}

export function examinar(vista: Vista, id: IdPieza, tarjeta: Tarjeta): PiezaViva | null {
  switch (id) {
    case 'programa':
      return elPrograma(vista);
    case 'mesa':
      return unaMesa(vista, 0);
    case 'mesa-grande':
      return unaMesa(vista, 1);
    case 'cota':
      return laCota(vista);
    case 'resumen':
      return elResumen(vista);
    case 'grafico':
      return elGrafico(vista);
    default:
      return unaDeVarias(vista, id, tarjeta);
  }
}

/** Las piezas que llevan en el nombre cuál son: un bucle, un mando, una matriz, un trozo suyo o un programa acabado. */
function unaDeVarias(vista: Vista, id: IdPieza, tarjeta: Tarjeta): PiezaViva | null {
  // Los trozos van primero porque son casi todas.
  const deMatriz = /^matriz-([a-z])(?:\/(\d+)-(\d+))?$/u.exec(id);
  if (deMatriz !== null) {
    const [, letra, fila, columna] = deMatriz;
    const matriz = MATRICES.find((una) => una.toLowerCase() === letra);
    if (matriz === undefined) return null;
    return fila === undefined
      ? unaMatriz(vista, matriz)
      : unTrozo(vista, matriz, Number(fila), Number(columna));
  }
  const bucle = /^bucle-(\d+)$/u.exec(id);
  if (bucle !== null) return elBucle(vista, Number(bucle[1]));
  const mando = [...mandosDe(vista), ...DE_LA_MESA].find((uno) => `mando-${uno}` === id);
  return mando === undefined ? unAcabado(vista, id, tarjeta) : elMando(vista, mando);
}
