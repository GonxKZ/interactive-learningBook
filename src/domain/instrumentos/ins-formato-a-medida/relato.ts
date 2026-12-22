/** Lo que se cuenta en cada paso. Todo sale del estado al que se acaba de llegar. */
import { ordenInfinito, sesgoDe } from '../../numeros/formato.ts';
import type { Modo } from '../../numeros/formato.ts';
import { deClave, parteEntera, racional } from '../../numeros/racional.ts';
import {
  decimal,
  escritoDe,
  finDeLaUltima,
  limiteDelInfinito,
  masUno,
  menorNormal,
  nombrar,
  zonaDe,
} from './lectura.ts';
import type { Estado, Fase, Guardado, Vecinos } from './lectura.ts';

export const NOMBRE_DEL_MODO: Readonly<Record<Modo, string>> = {
  'al-par': 'al más cercano',
  'hacia-cero': 'hacia cero',
  'hacia-arriba': 'hacia arriba',
  'hacia-abajo': 'hacia abajo',
};

const conSigno = (entero: number): string => String(entero).replace('-', '−');
const codigo = (texto: string): string => `\`${texto}\``;

export function contarVentana(estado: Estado): string {
  const { formato, exacto } = estado;
  const cual = escritoDe(estado);
  if (exacto === null || cual === null) return 'No hay ningún número que colocar.';
  const numero = deClave(exacto);
  const { clase, desde, hasta, exponente } = zonaDe(formato, numero);
  switch (clase) {
    case 'cero':
      return `${cual} no está en ninguna ventana. Tiene un patrón de bits para él.`;
    case 'subnormal':
    case 'hueco': {
      const donde = clase === 'hueco' ? 'el hueco que rodea al cero' : 'la zona de los subnormales';
      return `${cual} no llega al menor número normal, que es ${decimal(menorNormal(formato))}. Está en ${donde}.`;
    }
    case 'fuera':
      return `${cual} está fuera de todas las ventanas. La última acaba en ${decimal(finDeLaUltima(formato))}.`;
    case 'normal': {
      const [principio, final] =
        numero.n < 0n ? [`−${decimal(hasta)}`, `−${decimal(desde)}`] : [decimal(desde), decimal(hasta)];
      return `${cual} está en la ventana que va de ${principio} a ${final}, así que su exponente es ${conSigno(exponente)}.`;
    }
  }
}

export function contarPunto({ formato, exacto }: Estado): string {
  if (exacto === null) return 'No hay ningún número que colocar.';
  const { clase, hasta, paso, pasos } = zonaDe(formato, deClave(exacto));
  if (clase === 'cero') return 'No hay ningún paso que contar.';
  if (clase === 'fuera') return 'Tan lejos no hay pasos que contar.';
  if (clase === 'hueco') return `En el hueco no hay ningún número entre el 0 y ${decimal(hasta)}.`;
  const cuantos = decimal(racional(2n ** BigInt(formato.fraccion)));
  const reparto =
    clase === 'normal'
      ? `La ventana está partida en ${cuantos} pasos de ${decimal(paso)}.`
      : `Desde el cero hasta ${decimal(hasta)} hay ${cuantos} pasos de ${decimal(paso)}.`;
  const entero = parteEntera(pasos);
  const sitio =
    pasos.d === 1n
      ? `El número cae justo en el paso ${decimal(pasos)}.`
      : `El número cae entre el paso ${decimal(racional(entero))} y el ${decimal(masUno(entero))}, a ${decimal(pasos)} pasos del principio.`;
  return `${reparto} ${sitio}`;
}

/** Los dos vecinos en el orden de la recta. En los negativos, el de más magnitud es el de abajo. */
export function enLaRecta(
  { formato }: Estado,
  { abajo, arriba }: Vecinos,
  negativo: boolean,
): readonly [string, string] {
  const [menor, mayor] = negativo ? [arriba, abajo] : [abajo, arriba];
  return [nombrar(formato, negativo, menor), nombrar(formato, negativo, mayor)];
}

const pasaDelMayor = ({ formato }: Estado, { arriba, abajo }: Vecinos): boolean =>
  arriba !== abajo && BigInt(arriba) === ordenInfinito(formato);

export function contarVecinos(estado: Estado, vecinos: Vecinos): string {
  const cual = escritoDe(estado);
  if (estado.exacto === null || cual === null) return 'No hay ningún número que colocar.';
  const numero = deClave(estado.exacto);
  if (vecinos.abajo === vecinos.arriba)
    return `${cual} es uno de los números del formato y no hay que elegir.`;
  const negativo = numero.n < 0n;
  if (pasaDelMayor(estado, vecinos)) {
    const mayor = nombrar(estado.formato, negativo, vecinos.abajo);
    return negativo
      ? `${cual} pasa del número más negativo del formato, que es ${mayor}. Por debajo solo queda −∞.`
      : `${cual} pasa del mayor número del formato, que es ${mayor}. Por encima solo queda +∞.`;
  }
  const [menor, mayor] = enLaRecta(estado, vecinos, negativo);
  return `${cual} no está en el formato. Por debajo tiene el ${menor} y por encima, el ${mayor}.`;
}

export function contarEleccion(
  estado: Estado,
  vecinos: Vecinos,
  { negativo, orden, empate }: Guardado,
): string {
  const { formato, modo } = estado;
  const elegido = nombrar(formato, negativo, orden);
  if (vecinos.abajo === vecinos.arriba) return `Se guarda ${elegido}, sin error.`;
  if (modo !== 'al-par') return `Se redondea ${NOMBRE_DEL_MODO[modo]}, así que se guarda ${elegido}.`;
  if (pasaDelMayor(estado, vecinos)) {
    const limite = `${negativo ? '−' : ''}${decimal(limiteDelInfinito(formato))}`;
    const llega = orden === vecinos.arriba ? 'llega hasta él' : 'no llega';
    return `El límite está en ${limite}, a medio paso del ${nombrar(formato, negativo, vecinos.abajo)}. El número ${llega} y se guarda ${elegido}.`;
  }
  // Los dos extremos del hueco acaban en 0, y mirar el último bit no decide nada.
  if (empate && !formato.subnormales && BigInt(vecinos.abajo) === 0n)
    return `Está a la misma distancia de los dos. Aquí se guarda el ${elegido}.`;
  if (empate)
    return `Está a la misma distancia de los dos. Gana el ${elegido}, porque su último bit es un 0.`;
  return `El más cercano es ${elegido}. El otro está más lejos.`;
}

export function contarBits({ formato }: Estado, { orden, bits }: Guardado): string {
  const { exponente, fraccion } = bits;
  const cual = BigInt(orden);
  const infinito = ordenInfinito(formato);
  if (cual === 0n) {
    return `El cero se guarda con el exponente y la fracción a cero, ${codigo(exponente)} y ${codigo(fraccion)}.`;
  }
  if (cual === infinito) {
    return `El infinito se guarda con el exponente a unos, ${codigo(exponente)}, y la fracción a cero, ${codigo(fraccion)}.`;
  }
  if (cual > infinito) {
    return `Con el exponente a unos, ${codigo(exponente)}, y algo en la fracción, ${codigo(fraccion)}, los bits son un \`NaN\`.`;
  }
  const paso = `La fracción es el paso ${decimal(racional(BigInt(`0b${fraccion}`)))}, ${codigo(fraccion)}.`;
  const campo = Number(`0b${exponente}`);
  if (campo === 0) {
    return `El campo del exponente se queda a cero, ${codigo(exponente)}, y avisa de que delante no hay un 1. ${paso}`;
  }
  const sesgo = sesgoDe(formato);
  const verdadero = conSigno(campo - sesgo);
  return `El exponente ${verdadero} se guarda como ${verdadero} + ${String(sesgo)} = ${String(campo)}, o sea ${codigo(exponente)}. ${paso}`;
}

/** Lo que va a pasar, dicho antes de que pase. */
export const LO_QUE_TOCA: Readonly<Record<Exclude<Fase, 'escrito'>, string>> = {
  ventana: 'Buscar la ventana del número',
  punto: 'Medir en qué punto de la ventana está',
  vecinos: 'Mirar qué dos números del formato lo rodean',
  elegido: 'Elegir uno de los dos',
  guardado: 'Escribir los bits',
};
