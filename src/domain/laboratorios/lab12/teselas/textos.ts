/** Cómo se cuenta en la mesa `teselas` cada cosa que ocurre y cada cosa que va a ocurrir. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { decimal } from '../comun/cifras.ts';
import { minimoDeTraidos } from './cota.ts';
import type { Acabado, AccionDeTeselas, Cambio, Montaje } from './montaje.ts';
import { buclesDe, enOrden, letrasDe, paraQuedarseQuieta } from './programa.ts';
import type { Bucle, Eje, Orden, Programa } from './programa.ts';
import { MATRICES, cuantos, numeroDe } from './viajes.ts';
import type { Trabajo } from './viajes.ts';
import type { Matriz } from './toques.ts';

export type SucesoDeTeselas =
  | (Montaje & { readonly tipo: 'avanza'; readonly antes: Trabajo; readonly despues: Trabajo })
  | {
      readonly tipo: 'acaba';
      readonly acabado: Acabado;
      /** El programa que se acabó antes que este. */
      readonly anterior: Acabado | null;
      /** Si es la primera vez que se acaba, y su punto es nuevo. */
      readonly nuevo: boolean;
    }
  | {
      readonly tipo: 'cambia';
      readonly cambio: Cambio;
      readonly antes: Montaje;
      readonly despues: Montaje;
    }
  | {
      readonly tipo: 'no-procede';
      readonly porque: 'no-lo-usa' | 'no-vale' | 'no-hay-ese' | 'ya-esta' | 'acabado';
      readonly cambio: Cambio | null;
    };

export const idDeMatriz = (matriz: Matriz): string => `matriz-${matriz.toLowerCase()}`;

/**
 * Un entero escrito como en el resto del libro. Hasta cuatro cifras no lleva espacios y basta con `String`, que es
 * mucho más rápido: en cada paso se escriben cientos.
 */
export const entero = (valor: number): string =>
  Number.isInteger(valor) && valor >= 0 && valor < 10_000 ? String(valor) : decimal(valor, 0);

const contar = (cuantas: number, una: string, varias: string): string =>
  `${entero(cuantas)} ${cuantas === 1 ? una : varias}`;

/** «A, B y C», «`k` e `i`». */
export function enLista(cosas: readonly string[]): string {
  const ultima = cosas.at(-1) ?? '';
  if (cosas.length < 2) return ultima;
  return `${cosas.slice(0, -1).join(', ')} ${ultima === '`i`' ? 'e' : 'y'} ${ultima}`;
}

/** `A[3][0]`, como se escribe en el programa. */
export function escrito(clave: number): string {
  const { matriz, fila, columna } = numeroDe(clave);
  return `\`${matriz}[${String(fila)}][${String(columna)}]\``;
}

const porLado = (lado: number): string => `${String(lado)} × ${String(lado)}`;

export const enLetras = (orden: Orden): string => enLista(enOrden(orden).map((letra) => `\`${letra}\``));

/** «Producto por teselas de 8 × 8, en el orden `i`, `j` y `k`». */
export function titulo(programa: Programa): string {
  if (programa.que === 'atencion') {
    const { manera, tesela } = programa;
    const suya =
      manera === 'guardada' ? 'Atención que guarda los parecidos' : 'Atención que no guarda los parecidos';
    return tesela === 1 ? suya : `${suya}, por teselas de ${porLado(tesela)}`;
  }
  const { tesela, grande, orden } = programa;
  const como = tesela === 1 ? 'Producto sin trocear' : `Producto por teselas de ${porLado(tesela)}`;
  const dentro = grande === 0 ? '' : `, dentro de otras de ${porLado(grande)}`;
  return `${como}${dentro}, en el orden ${enLetras(orden)}`;
}

/** El nombre de la variable de un bucle: `i`, `it` si salta de tesela en tesela, `ig` si salta de grande en grande. */
export const variable = ({ eje, recorre }: Bucle): string =>
  `${eje}${{ numero: '', tesela: 't', 'tesela-grande': 'g' }[recorre]}`;

/** La matriz que no cambia de tesela mientras da vueltas el último bucle de los que saltan. */
export function laQuieta({ orden }: { readonly orden: string }): Matriz {
  const ultimo = orden.at(-1);
  if (ultimo === 'k') return 'C';
  return ultimo === 'j' ? 'A' : 'B';
}

/** La cuenta que hace una vuelta, dicha con los números que usa. */
function laCuenta(programa: Programa, vuelta: number): string {
  const { i, j, k } = letrasDe(buclesDe(programa), vuelta);
  const [fila, columna, medio] = [String(i), String(j), String(k)];
  if (programa.que === 'producto') {
    return `\`C[${fila}][${columna}] += A[${fila}][${medio}] * B[${medio}][${columna}]\``;
  }
  if (programa.manera === 'sin-guardar') {
    return `La consulta ${fila} se compara con la clave ${columna}, y el valor ${columna} se suma a la salida con ese peso`;
  }
  switch (k) {
    case 0:
      return `Se calcula el parecido de la consulta ${fila} con la clave ${columna}, se apunta en \`S[${fila}][${columna}]\` y se mira si es el mayor de la fila`;
    case 1:
      return `La softmax le resta a \`S[${fila}][${columna}]\` el mayor de su fila, lo cambia por su exponencial y la suma al total`;
    default:
      return `El valor ${columna} se suma a la salida de la consulta ${fila} con su peso, \`S[${fila}][${columna}]\``;
  }
}

const resta = (despues: readonly number[], antes: readonly number[]): readonly number[] =>
  despues.map((uno, n) => uno - (antes[n] ?? 0));

/** «576 de A y 13 824 de B». */
const deCadaMatriz = (porMatriz: readonly number[]): string =>
  enLista(porMatriz.flatMap((uno, n) => (uno === 0 ? [] : [`${entero(uno)} de ${MATRICES[n] ?? ''}`])));

function losQueVuelven(sucios: number, salen: number, adonde: string): string {
  if (sucios === 0) return 'No han cambiado, así que no hay que devolver nada';
  if (sucios === salen) return `Han cambiado todos y vuelven ${adonde}`;
  return contar(sucios, `ha cambiado y vuelve ${adonde}`, `han cambiado y vuelven ${adonde}`);
}

function unaVuelta(programa: Programa, antes: Trabajo, despues: Trabajo): string {
  const [mesa, ahora] = [antes.mesas[0]?.dentro ?? [], despues.mesas[0]?.dentro ?? []];
  const cuenta = laCuenta(programa, antes.hechas);
  const llegan = resta(despues.mesas[0]?.viajes.traidos ?? [], antes.mesas[0]?.viajes.traidos ?? []);
  const total = cuantos(llegan);
  const trae =
    total === 0 ? 'Todo lo que hace falta estaba en la mesa.' : `Hay que traer ${deCadaMatriz(llegan)}.`;
  const siguen = new Set(ahora.map(({ clave }) => clave));
  const salen = mesa.filter(({ clave }) => !siguen.has(clave));
  if (salen.length === 0) return `${cuenta}. ${trae}`;
  const sucios = salen.filter(({ cambiado }) => cambiado);
  const cuales =
    salen.length > 3 ? `${entero(salen.length)} números` : enLista(salen.map(({ clave }) => escrito(clave)));
  const motivo =
    salen.length === 1
      ? 'que es el que lleva más tiempo sin usarse'
      : 'que son los que llevan más tiempo sin usarse';
  const adonde = despues.mesas.length > 1 ? 'a la mesa grande' : 'al estante';
  const [sale, vuelve] =
    salen.length === 1
      ? [
          'sale',
          sucios.length === 0
            ? 'No ha cambiado, así que no hay que devolverlo'
            : `Ha cambiado y vuelve ${adonde}`,
        ]
      : ['salen', losQueVuelven(sucios.length, salen.length, adonde)];
  return `${cuenta}. ${trae} Para hacerle sitio ${sale} ${cuales}, ${motivo}. ${vuelve}.`;
}

function muchasVueltas(antes: Trabajo, despues: Trabajo, programa: Programa): string {
  const de = (que: 'traidos' | 'devueltos', n: number): readonly number[] =>
    resta(despues.mesas[n]?.viajes[que] ?? [], antes.mesas[n]?.viajes[que] ?? []);
  const vueltas = despues.hechas - antes.hechas;
  const cuentas =
    programa.que === 'producto' ? `Son ${entero(vueltas)} cuentas.` : `Son ${entero(vueltas)} parejas.`;
  const frase = (n: number): string => {
    const [llegan, vuelven] = [de('traidos', n), de('devueltos', n)];
    const vuelta =
      cuantos(vuelven) === 0
        ? ''
        : ` ${cuantos(vuelven) === 1 ? 'Vuelve' : 'Vuelven'} ${deCadaMatriz(vuelven)}.`;
    if (cuantos(llegan) === 0) return `No hay que traer nada.${vuelta}`;
    return `${cuantos(llegan) === 1 ? 'Se trae' : 'Se traen'} ${deCadaMatriz(llegan)}.${vuelta}`;
  };
  if (despues.mesas.length === 1) return `${cuentas} ${frase(0)}`;
  return `${cuentas} A la mesa pequeña: ${conMinuscula(frase(0))} A la grande, desde el estante: ${conMinuscula(frase(1))}`;
}

const conMinuscula = (texto: string): string => texto.charAt(0).toLowerCase() + texto.slice(1);

export const viajesDe = ({ traidos, devueltos }: Acabado): number =>
  (traidos.at(-1) ?? 0) + (devueltos.at(-1) ?? 0);

function loQueSale(acabado: Acabado, anterior: Acabado | null, nuevo: boolean): string {
  const [traidos, devueltos] = [acabado.traidos.at(-1) ?? 0, acabado.devueltos.at(-1) ?? 0];
  const total = `El programa ha acabado. Del estante han salido ${entero(traidos)} números y han vuelto ${entero(devueltos)}: ${entero(viajesDe(acabado))} viajes.`;
  const minimo = ((): string => {
    if (acabado.programa.que === 'atencion') return '';
    const caben = cuantos(acabado.sitios);
    const suyo = minimoDeTraidos(acabado.programa.lado, caben);
    return ` Con ${entero(caben)} sitios, en ningún orden se puede hacer trayendo menos de ${entero(Math.ceil(suyo))}, y este ha traído ${traidos === suyo ? 'justo esos' : `${decimal(traidos / suyo, 1)} veces esos`}.`;
  })();
  const comparado = ((): string => {
    if (anterior === null) return '';
    const veces = viajesDe(anterior) / viajesDe(acabado);
    if (veces > 0.95 && veces < 1.05) return ' Son casi los mismos viajes que antes.';
    return veces > 1
      ? ` Son ${decimal(veces, 1)} veces menos viajes que antes.`
      : ` Son ${decimal(1 / veces, 1)} veces más viajes que antes.`;
  })();
  return `${total}${minimo}${comparado}${nuevo ? '' : ' Su punto ya estaba puesto.'}`;
}

function loQueCambia(cambio: Cambio, antes: Montaje, despues: Montaje): string {
  const { programa } = despues;
  switch (cambio.mando) {
    case 'tesela': {
      if (cambio.a === 1) return 'Ahora no se trocea: se va número a número por las matrices enteras.';
      if (programa.que === 'atencion') {
        return `Ahora se cogen las consultas y las claves de ${String(cambio.a)} en ${String(cambio.a)}.`;
      }
      const quieta = laQuieta(programa);
      const otras = enLista(['A', 'B', 'C'].filter((una) => una !== quieta).map((una) => `de ${una}`));
      return `Ahora se trabaja por teselas de ${porLado(cambio.a)}. La de ${quieta} se queda quieta mientras pasan las otras. Con lo que hace falta ${otras} son ${entero(paraQuedarseQuieta(cambio.a))} números, y en la mesa caben ${entero(despues.sitios[0] ?? 0)}.`;
    }
    case 'grande':
      return cambio.a === 0
        ? 'Ahora se trocea una sola vez.'
        : `Ahora se trocea dos veces: primero en teselas de ${porLado(cambio.a)}, para la mesa grande, y cada una de ellas en otras más pequeñas, para la pequeña.`;
    case 'orden':
      return programa.que === 'producto'
        ? `Ahora los bucles van en el orden ${enLetras(cambio.a)}. Lo que se queda quieto mientras gira el último es ${laQuieta(programa)}. Son las mismas cuentas en otro orden.`
        : '';
    case 'manera':
      return cambio.a === 'guardada'
        ? 'Ahora se escribe la matriz de parecidos entera, se le pasa la softmax y después se usa.'
        : 'Ahora no se guarda la matriz de parecidos. Cada parecido se usa en cuanto se calcula, y de cada consulta solo se apuntan el mayor y la suma.';
    case 'posiciones':
      return `Ahora hay ${entero(cambio.a)} posiciones. Todos los parecidos son ${entero(cambio.a ** 2)} números.`;
    case 'sitio':
      return `En la mesa caben ahora ${entero(cambio.a)} números, y antes cabían ${entero(antes.sitios[0] ?? 0)}.`;
    case 'sitio-grande':
      if (cambio.a === 0) return 'Ahora hay una sola mesa.';
      return antes.sitios[1] === undefined
        ? `Entre la mesa y el estante hay ahora otra mesa, donde caben ${entero(cambio.a)} números.`
        : `En la mesa grande caben ahora ${entero(cambio.a)} números, y antes cabían ${entero(antes.sitios[1])}.`;
  }
}

const NEGATIVAS: Readonly<Record<Extract<SucesoDeTeselas, { tipo: 'no-procede' }>['porque'], string>> = {
  'no-lo-usa': 'Este programa no tiene eso.',
  'no-hay-ese': 'Ese tamaño no está entre los que se pueden poner.',
  'no-vale':
    'Así no se puede trocear: las teselas tienen que caber un número justo de veces en la matriz, y las pequeñas en las grandes.',
  'ya-esta': 'El programa ya estaba así.',
  acabado: 'El programa ya ha acabado. Cambia algo para empezar otra vez.',
};

/** Las matrices que han hecho algún viaje a una mesa, o desde ella, entre dos momentos. */
const lasQueViajan = (antes: Trabajo, despues: Trabajo, mesa: number): readonly Matriz[] =>
  MATRICES.filter((_, n) =>
    (['traidos', 'devueltos'] as const).some(
      (que) => despues.mesas[mesa]?.viajes[que][n] !== antes.mesas[mesa]?.viajes[que][n],
    ),
  );

/**
 * Dónde se ve lo que ha viajado. Las matrices están en el estante, así que en ellas solo se nota lo que sale de allí o
 * vuelve. Con dos mesas, lo que va de una a otra se ve en la pequeña.
 */
function dondeSeVe(antes: Trabajo, despues: Trabajo): readonly string[] {
  const ultima = despues.mesas.length - 1;
  const entreMesas = ultima > 0 && lasQueViajan(antes, despues, 0).length > 0;
  return [...(entreMesas ? ['mesa'] : []), ...lasQueViajan(antes, despues, ultima).map(idDeMatriz)];
}

/** La pieza donde se ve un cambio. Quitar la mesa grande se ve en la otra, que se queda sola. */
function dondeCambia({ mando, a }: Cambio): string {
  if (mando === 'sitio') return 'mesa';
  if (mando === 'sitio-grande') return a === 0 ? 'mesa' : 'mesa-grande';
  return 'programa';
}

export function narrar(suceso: SucesoDeTeselas): Narracion {
  switch (suceso.tipo) {
    case 'avanza': {
      const { programa, antes, despues } = suceso;
      return {
        texto:
          despues.hechas - antes.hechas === 1
            ? unaVuelta(programa, antes, despues)
            : muchasVueltas(antes, despues, programa),
        piezas: ['programa', ...dondeSeVe(antes, despues)],
      };
    }
    case 'acaba':
      return {
        texto: loQueSale(suceso.acabado, suceso.anterior, suceso.nuevo),
        ...(suceso.nuevo ? { piezas: ['grafico'] } : {}),
      };
    case 'cambia': {
      const { cambio, antes, despues } = suceso;
      return {
        texto: `${loQueCambia(cambio, antes, despues)} La mesa se vacía y se empieza otra vez.`,
        piezas: [dondeCambia(cambio)],
      };
    }
    case 'no-procede':
      return { texto: NEGATIVAS[suceso.porque] };
  }
}

export function anunciar(accion: AccionDeTeselas, { programa }: Montaje): string {
  if (accion.tipo === 'avanzar') {
    const bucles = buclesDe(programa);
    const bucle = bucles[accion.bucle];
    if (bucle === undefined) return 'Haz lo que falta del programa';
    if (accion.bucle === bucles.length - 1) return 'Haz la cuenta siguiente';
    return `Sigue hasta que el bucle \`${variable(bucle)}\` acabe una vuelta`;
  }
  const { cambio } = accion;
  switch (cambio.mando) {
    case 'tesela':
      return cambio.a === 1 ? 'No trocees' : `Trocea en teselas de ${porLado(cambio.a)}`;
    case 'grande':
      return cambio.a === 0 ? 'Trocea una sola vez' : `Trocea también en teselas de ${porLado(cambio.a)}`;
    case 'orden':
      return `Pon los bucles en el orden ${enLetras(cambio.a)}`;
    case 'manera':
      return cambio.a === 'guardada' ? 'Guarda la matriz de parecidos' : 'No guardes la matriz de parecidos';
    case 'posiciones':
      return `Pon ${entero(cambio.a)} posiciones`;
    case 'sitio':
      return `Pon una mesa donde quepan ${entero(cambio.a)} números`;
    case 'sitio-grande':
      return cambio.a === 0
        ? 'Quita la mesa grande'
        : `Pon detrás una mesa donde quepan ${entero(cambio.a)} números`;
  }
}

/** Las letras que mueve cada bucle, para decir qué recorre. */
export const QUE_RECORRE: Readonly<Record<Eje, string>> = {
  i: 'las filas de A y de C',
  j: 'las columnas de B y de C',
  k: 'las columnas de A y las filas de B',
};
