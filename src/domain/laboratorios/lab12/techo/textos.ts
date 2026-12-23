/** Cómo se cuenta en la mesa `techo` lo que hace cada programa y lo que cambia al tocarlo. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { bytes as enBytes, caudal, decimal, operaciones, porcentaje } from '../comun/cifras.ts';
import { REGION, TAMANO, claveDe } from './programa.ts';
import type { Orden, Programa, Sitio } from './programa.ts';
import { caudalDeMemoria, freno, gflopsDe, usoDe } from './punto.ts';
import type { Punto } from './punto.ts';
import type { Recurso, Techo } from './tejados.ts';
import type { AccionDeTecho } from './motor.ts';

export type Mando = keyof Programa;

export type SucesoDeTecho =
  | {
      readonly tipo: 'corre';
      readonly punto: Punto;
      readonly antes: Punto | null;
      /** Si es la primera vez que corre este programa, y su punto es nuevo. */
      readonly nuevo: boolean;
    }
  | {
      readonly tipo: 'cambia';
      readonly mando: Mando;
      readonly antes: Programa;
      readonly despues: Programa;
      /** El techo más bajo de cada uno, en operaciones por nanosegundo. */
      readonly techoDeAntes: TechoContado;
      readonly techoDeDespues: TechoContado;
    }
  | {
      readonly tipo: 'no-procede';
      readonly porque: 'no-existe' | 'ya-esta' | 'no-lo-usa' | 'ya-ha-corrido';
      readonly programa: Programa;
    };

export interface TechoContado {
  readonly recurso: Recurso;
  readonly gflops: number;
}

export const contado = ({ recurso, ritmo }: Techo, flop: number): TechoContado => ({
  recurso,
  gflops: ritmo * flop,
});

/** Un techo, dicho por el recurso que lo pone. */
export const EL_DEL: Readonly<Record<Recurso, string>> = {
  memoria: 'el de la memoria',
  l2: 'el de la L2',
  l1: 'el de la L1',
  unidades: 'el de las unidades',
};

export const EN: Readonly<Record<Sitio, string>> = {
  l1: 'la L1 de cada SM',
  l2: 'la L2',
  memoria: 'la memoria de la tarjeta',
};

const CABEN: Readonly<Record<Sitio, string>> = {
  l1: 'caben en la L1 de cada SM',
  l2: 'caben en la L2',
  memoria: 'no caben en ninguna caché: vienen siempre de la memoria',
};

const A_LA_VEZ: Readonly<Record<Orden, string>> = {
  disperso: 'teselas repartidas por toda la matriz, que casi no comparten datos',
  filas: 'teselas de la misma fila, que comparten los datos de A',
  cuadro: 'cuadros de 6 × 6 teselas, que comparten los de A y los de B',
};

const minuscula = (texto: string): string => texto.charAt(0).toLowerCase() + texto.slice(1);

const plural = (cuantas: number, una: string, varias: string): string =>
  `${decimal(cuantas, 0)} ${cuantas === 1 ? una : varias}`;

/** «1 FMA», «8 sumas». */
const instrucciones = (cuantas: number, operacion: Programa['operacion']): string =>
  operacion === 'fma' ? plural(cuantas, 'FMA', 'FMA') : plural(cuantas, 'suma', 'sumas');

/** «Copiar un arreglo», «Multiplicar dos matrices con teselas de 32 × 32». */
export function titulo({ nombre, cuentas, operacion, precision, sitio, tesela }: Programa): string {
  switch (nombre) {
    case 'copia':
      return 'Copiar un arreglo';
    case 'escalar':
      return 'Producto escalar';
    case 'matriz-vector':
      return 'Matriz por vector';
    case 'matriz-matriz':
      return `Matriz por matriz, con teselas de ${String(tesela)} × ${String(tesela)}`;
    case 'cuentas':
      return `${instrucciones(cuentas, operacion)} con cada \`${precision}\`, desde ${EN[sitio]}`;
  }
}

/** Qué ha cambiado en el programa, dicho por lo que hace y no por el nombre del mando. */
function loQueCambia(mando: Mando, antes: Programa, despues: Programa): string {
  switch (mando) {
    case 'nombre':
      return `Ahora el programa es otro: ${minuscula(titulo(despues))}.`;
    case 'cuentas':
      return `Con cada número que llega se ${despues.cuentas === 1 ? 'hace' : 'hacen'} ${instrucciones(despues.cuentas, despues.operacion)} en vez de ${decimal(antes.cuentas, 0)}. Hay que traer los mismos bytes.`;
    case 'operacion':
      return despues.operacion === 'fma'
        ? 'Cada instrucción multiplica y suma a la vez (FMA): son dos operaciones donde antes había una.'
        : 'Cada instrucción solo suma: es una operación donde antes había dos.';
    case 'precision':
      return despues.precision === 'double'
        ? 'Los números son `double`. Ocupan 8 bytes en vez de 4, y cada SM tiene 2 unidades para ellos frente a las 128 de `float`.'
        : 'Los números son `float`. Ocupan 4 bytes en vez de 8, y cada SM tiene 128 unidades para ellos frente a las 2 de `double`.';
    case 'sitio':
      return `El programa recorre ${enBytes(REGION[despues.sitio])} una y otra vez, y ${CABEN[despues.sitio]}.`;
    case 'tesela': {
      const veces = despues.tesela / antes.tesela;
      const [lado, area] = [Math.max(veces, 1 / veces), Math.max(veces, 1 / veces) ** 2];
      const cuanto = veces > 1 ? 'más' : 'menos';
      const datos = veces > 1 ? 'solo ' : '';
      return `Cada bloque de hilos calcula una tesela de ${String(despues.tesela)} × ${String(despues.tesela)}. Son ${decimal(area, 0)} veces ${cuanto} resultados y ${datos}${decimal(lado, 0)} veces ${cuanto} datos.`;
    }
    case 'orden':
      return `Los SM calculan a la vez ${A_LA_VEZ[despues.orden]}.`;
  }
}

function loQueHaceElTecho(antes: TechoContado, despues: TechoContado): string {
  if (despues.gflops === 0) return 'No hace ninguna cuenta, así que solo se mide en bytes.';
  const [de, a] = [operaciones(antes.gflops), operaciones(despues.gflops)];
  const suyo = EL_DEL[despues.recurso];
  if (antes.gflops === 0) return `Su techo más bajo es ${suyo}, a ${a}.`;
  if (antes.recurso !== despues.recurso) {
    return `Antes lo frenaba ${EL_DEL[antes.recurso]}, a ${de}. Ahora el techo más bajo es ${suyo}, a ${a}.`;
  }
  const cambio = despues.gflops / antes.gflops;
  if (Math.abs(cambio - 1) < 1e-9) {
    return `El techo más bajo sigue siendo ${suyo}, a ${a}, y no se ha movido.`;
  }
  return `El techo más bajo sigue siendo ${suyo}, que ${cambio > 1 ? 'sube' : 'baja'} de ${de} a ${a}.`;
}

/** Lo que alcanza el programa, y quién espera a quién. */
function loQueAlcanza(punto: Punto): string {
  const suyo = freno(punto);
  const parte = usoDe(punto, suyo);
  const memoria = caudalDeMemoria(punto);
  const hace =
    punto.gasto.flop === 0
      ? `Mueve ${caudal(memoria)} y no hace ninguna cuenta.`
      : `Hace ${operaciones(gflopsDe(punto))}${memoria > 0 ? ` y mueve ${caudal(memoria)} de la memoria` : ' sin tocar la memoria de la tarjeta'}.`;
  const alcanza = `Es el ${porcentaje(parte)} de su techo más bajo, ${EL_DEL[suyo]}.`;
  return `${hace} ${alcanza} ${quienEspera(punto, suyo)}`;
}

function quienEspera(punto: Punto, suyo: Recurso): string {
  const otro: Recurso = suyo === 'unidades' ? (punto.gasto.memoria > 0 ? 'memoria' : 'l1') : 'unidades';
  if (punto.gasto.flop === 0) return 'Las unidades que hacen cuentas no tienen nada que hacer.';
  const uso = usoDe(punto, otro);
  const cuanto = uso < 0.01 ? 'menos del 1 %' : `el ${porcentaje(uso)}`;
  return otro === 'unidades'
    ? `Las unidades trabajan ${cuanto} del tiempo, y el resto esperan datos.`
    : `${otro === 'memoria' ? 'La memoria' : 'La L1'} trabaja ${cuanto} del tiempo: los datos llegan antes de que las unidades acaben con los anteriores.`;
}

function comparado(punto: Punto, antes: Punto | null): string {
  if (antes === null || antes.gasto.flop === 0 || punto.gasto.flop === 0) return '';
  const veces = gflopsDe(punto) / gflopsDe(antes);
  if (veces > 0.95 && veces < 1.05) return ' Hace casi las mismas operaciones por segundo que el anterior.';
  const cuantas = Math.max(veces, 1 / veces);
  return ` Va ${decimal(cuantas, cuantas < 10 ? 1 : 0)} veces más ${veces > 1 ? 'deprisa' : 'despacio'} que el anterior.`;
}

export const idDelPunto = (programa: Programa): string => `punto-${claveDe(programa).replaceAll(' ', '-')}`;

export function narrar(suceso: SucesoDeTecho): Narracion {
  switch (suceso.tipo) {
    case 'corre':
      return {
        texto: `${loQueAlcanza(suceso.punto)}${comparado(suceso.punto, suceso.antes)}${suceso.nuevo ? '' : ' Su punto ya estaba puesto.'}`,
        piezas: [
          suceso.nuevo ? idDelPunto(suceso.punto.programa) : 'programa',
          `techo-${freno(suceso.punto)}`,
        ],
      };
    case 'cambia':
      return {
        texto: `${loQueCambia(suceso.mando, suceso.antes, suceso.despues)} ${loQueHaceElTecho(suceso.techoDeAntes, suceso.techoDeDespues)}`,
        piezas: ['programa'],
      };
    case 'no-procede':
      return { texto: negativa(suceso) };
  }
}

function negativa({ porque, programa }: Extract<SucesoDeTecho, { tipo: 'no-procede' }>): string {
  switch (porque) {
    case 'no-existe':
      return 'Ese programa no está medido, y la mesa solo enseña los que sí lo están.';
    case 'ya-esta':
      return 'El programa ya estaba así.';
    case 'no-lo-usa':
      return `Eso no cambia nada en este programa: ${minuscula(titulo(programa))}.`;
    case 'ya-ha-corrido':
      return 'Este programa ya ha corrido, y su punto está puesto. Cambia algo antes de volver a ejecutarlo.';
  }
}

export function anunciar(accion: AccionDeTecho, { programa }: { readonly programa: Programa }): string {
  if (accion.tipo === 'correr') return 'Ejecuta el programa en la GPU y mira hasta dónde llega';
  const { cambio } = accion;
  switch (cambio.mando) {
    case 'nombre':
      return `Cambia de programa: ${minuscula(titulo({ ...programa, nombre: cambio.a }))}`;
    case 'cuentas':
      return `Haz ${instrucciones(cambio.a, programa.operacion)} con cada número`;
    case 'operacion':
      return cambio.a === 'fma' ? 'Multiplica y suma en una sola instrucción' : 'Usa solo sumas';
    case 'precision':
      return `Usa números \`${cambio.a}\`, de ${String(TAMANO[cambio.a])} bytes`;
    case 'sitio':
      return `Recorre ${enBytes(REGION[cambio.a])}, que ${CABEN[cambio.a]}`;
    case 'tesela':
      return `Calcula teselas de ${String(cambio.a)} × ${String(cambio.a)}`;
    case 'orden':
      return `Calcula a la vez ${A_LA_VEZ[cambio.a]}`;
  }
}
