/** Cómo se cuenta en la mesa `ocupacion` quién entra en el SM, quién lanza y quién espera. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { decimal, porcentaje } from '../comun/cifras.ts';
import { ADA } from './almacen.ts';
import { ritmoDe } from './lanzamiento.ts';
import type { Lanzamiento, Puesto } from './lanzamiento.ts';
import type { AccionDeOcupacion } from './motor.ts';
import { BLOQUES, MAS_REGISTROS, claveDe, compilado, repartoDe, trabajoDe } from './programa.ts';
import type { Programa } from './programa.ts';
import { PARTES } from './turnos.ts';
import type { Ciclos, Clase, Espera, Turno } from './turnos.ts';

export type Motivo =
  'no-existe' | 'ya-esta' | 'con-tope' | 'no-hay-tantos' | 'hacen-falta' | 'no-tantos-bloques' | 'ha-acabado';

export type SucesoDeOcupacion =
  | {
      readonly tipo: 'cambia';
      readonly que: 'poner' | 'registros' | 'mandar';
      readonly antes: Puesto;
      readonly ahora: Puesto;
    }
  | { readonly tipo: 'ciclo'; readonly ciclo: number; readonly turnos: readonly Turno[] }
  | {
      readonly tipo: 'acaban';
      readonly ciclo: number;
      readonly acaban: readonly number[];
      readonly entran: readonly number[];
      /** Los que siguen esperando. */
      readonly fuera: number;
    }
  | { readonly tipo: 'final'; readonly lanzamiento: Lanzamiento; readonly antes: Lanzamiento | null }
  | { readonly tipo: 'no-procede'; readonly porque: Motivo; readonly programa: Programa };

export const cuantos = (n: number, uno: string, varios: string): string =>
  `${decimal(n, 0)} ${n === 1 ? uno : varios}`;

/** «3», «3 y 7», «0, 1, 2 y 3». */
export function lista(numeros: readonly number[]): string {
  const [ultimo = '', ...resto] = numeros.map(String).reverse();
  return resto.length === 0 ? ultimo : `${resto.reverse().join(', ')} y ${ultimo}`;
}

const minuscula = (texto: string): string => texto.charAt(0).toLowerCase() + texto.slice(1);

/** «4 cadenas de cuentas», «Tesela de 6 × 6, con 40 registros como mucho». */
export function titulo({ nombre, tamano, tope }: Programa): string {
  if (nombre === 'cadenas')
    return tamano === 1 ? 'Una cadena de cuentas' : `${String(tamano)} cadenas de cuentas`;
  const suyo = `Tesela de ${String(tamano)} × ${String(tamano)}`;
  return tope === null ? suyo : `${suyo}, con ${String(tope)} registros como mucho`;
}

/** Qué hace cada hilo. */
export function queHace(programa: Programa): string {
  const { nombre, tamano } = programa;
  if (nombre === 'cadenas') {
    return tamano === 1
      ? 'Cada hilo repite una multiplicación con suma sobre el resultado de la anterior.'
      : `Cada hilo lleva ${String(tamano)} resultados a la vez, y en cada uno repite una multiplicación con suma sobre el anterior.`;
  }
  const { filas, columnas, derramados } = trabajoDe(programa);
  const derrama =
    derramados === 0
      ? ''
      : ` No le caben todos: en cada paso, ${String(derramados)} van a la memoria y vuelven.`;
  return `Cada hilo guarda ${String(filas * columnas)} resultados. En cada paso hace ${String(filas * columnas)} cuentas con ${String(filas + columnas)} números, y mientras tanto pide a la memoria los del paso siguiente.${derrama}`;
}

/** Cuántos registros se lleva cada warp y cuántos bloques caben por eso. */
function elReparto({ programa, registros }: Puesto): string {
  const { porWarp, warpsPorParte, bloques, warps, topes } = repartoDe(programa, registros);
  const dados = porWarp / 32;
  const redondeo = dados === registros ? '' : `, que se dan como ${String(dados)}`;
  const gasta = `Cada hilo usa ${String(registros)} registros${redondeo}, y el warp se lleva ${decimal(porWarp, 0)}.`;
  const cabe = topes.includes('registros')
    ? `En cada parte del SM hay sitio para ${cuantos(warpsPorParte, 'warp', 'warps')}, así que caben ${cuantos(bloques, 'bloque', 'bloques')}: ${String(warps)} warps.`
    : `Con eso sobran registros, y entran los ${String(warps)} warps que admite un SM.`;
  return `${gasta} ${cabe}`;
}

function losQueEntran({ programa, registros, bloques }: Puesto): string {
  const { bloques: caben } = repartoDe(programa, registros);
  const fuera = bloques - caben;
  if (fuera <= 0) {
    return bloques === 1
      ? 'Entra el bloque que hay que hacer.'
      : `Entran los ${String(bloques)} bloques que hay que hacer.`;
  }
  return `De los ${String(bloques)} bloques que hay que hacer, ${cuantos(fuera, 'espera', 'esperan')} fuera: ${String(fuera * PARTES)} warps.`;
}

function loQueCambia({ que, antes, ahora }: Extract<SucesoDeOcupacion, { tipo: 'cambia' }>): string {
  switch (que) {
    case 'poner':
      return `Ahora el kernel es otro: ${minuscula(titulo(ahora.programa))}. ${queHace(ahora.programa)} ${elReparto(ahora)} ${losQueEntran(ahora)}`;
    case 'registros': {
      const [cabian, caben] = [antes, ahora].map(
        ({ programa, registros }) => repartoDe(programa, registros).warps,
      );
      const cambio = cabian === caben ? 'Caben los mismos que antes.' : `Antes cabían ${String(cabian)}.`;
      return `${elReparto(ahora)} ${cambio} ${losQueEntran(ahora)}`;
    }
    case 'mandar':
      return antes.bloques === ahora.bloques
        ? `Se le vuelven a mandar los mismos bloques, desde el principio. ${losQueEntran(ahora)}`
        : `El SM tiene que hacer ${cuantos(ahora.bloques, 'bloque', 'bloques')} de 4 warps. ${losQueEntran(ahora)}`;
  }
}

const LANZA: Readonly<Record<Clase, readonly [uno: string, varios: string]>> = {
  cuenta: ['lanza una cuenta del warp', 'lanzan una cuenta cada una, de los warps'],
  lee: ['pide a la memoria un número para el warp', 'piden un número cada una a la memoria, para los warps'],
  recupera: [
    'recupera de la memoria un resultado del warp',
    'recuperan un resultado cada una de la memoria, de los warps',
  ],
  guarda: [
    'guarda en la memoria un resultado del warp',
    'guardan un resultado cada una en la memoria, de los warps',
  ],
};

export const ESPERA: Readonly<Record<Espera | 'nadie', string>> = {
  cuenta: 'a todos sus warps les falta el resultado de su cuenta anterior',
  lectura: 'a sus warps les falta un número que viene de la memoria',
  cola: 'la memoria no admite más peticiones',
  nadie: 'no le queda ningún warp',
};

/** Lo que ha hecho cada parte en un ciclo, juntando las que han hecho lo mismo. */
function enUnCiclo(turnos: readonly Turno[]): string {
  const grupos = new Map<
    string,
    { readonly partes: number[]; readonly warps: number[]; readonly turno: Turno }
  >();
  for (const [parte, turno] of turnos.entries()) {
    const clave = 'espera' in turno ? `espera ${turno.espera}` : turno.clase;
    const grupo = grupos.get(clave) ?? { partes: [], warps: [], turno };
    grupos.set(clave, grupo);
    grupo.partes.push(parte);
    if ('warp' in turno) grupo.warps.push(turno.warp);
  }
  return [...grupos.values()]
    .map(({ partes, warps, turno }) => {
      const varias = partes.length > 1;
      const quien = varias ? `Las partes ${lista(partes)}` : `La parte ${lista(partes)}`;
      const todas = partes.length === PARTES ? 'Las cuatro partes del SM' : quien;
      if ('clase' in turno) return `${todas} ${LANZA[turno.clase][varias ? 1 : 0]} ${lista(warps)}.`;
      return `${todas} ${varias ? 'pierden' : 'pierde'} el ciclo: ${ESPERA[turno.espera]}.`;
    })
    .join(' ');
}

const losBloques = (cuales: readonly number[], uno: string, varios: string): string =>
  cuales.length === 1 ? `${uno} el bloque ${lista(cuales)}` : `${varios} los bloques ${lista(cuales)}`;

function acaban({
  ciclo,
  acaban: cuales,
  entran,
  fuera,
}: Extract<SucesoDeOcupacion, { tipo: 'acaban' }>): string {
  const salen = `En el ciclo ${decimal(ciclo, 0)} ${losBloques(cuales, 'acaba', 'acaban')} y ${cuales.length === 1 ? 'deja' : 'dejan'} libres sus registros.`;
  if (entran.length === 0) return salen;
  const quedan =
    fuera === 0 ? 'Ya no espera nadie fuera.' : `Fuera ${fuera === 1 ? 'queda' : 'quedan'} ${String(fuera)}.`;
  return `${salen} En su sitio ${losBloques(entran, 'entra', 'entran')}. ${quedan}`;
}

/** Lo que ha tenido parados a los planificadores, si han perdido ciclos. */
function elFreno(turnos: Ciclos): string {
  const total = Object.values(turnos).reduce((suma, uno) => suma + uno, 0);
  const lanza = `Las cuatro partes han lanzado algo en el ${porcentaje(turnos.lanza / total)} de sus ciclos.`;
  const esperas = (['cuenta', 'lectura', 'cola', 'nadie'] as const).map((cual) => ({
    cual,
    ciclos: turnos[cual],
  }));
  const peor = esperas.reduce((mas, uno) => (uno.ciclos > mas.ciclos ? uno : mas));
  if (peor.ciclos / total < 0.02) return lanza;
  const motivo = {
    cuenta: 'el resultado de una cuenta',
    lectura: 'números de la memoria',
    cola: 'sitio en la cola de la memoria',
    nadie: 'a que acabaran las otras partes',
  }[peor.cual];
  return `${lanza} Los demás se han ido sobre todo en esperar ${motivo}.`;
}

const vecesMas = (razon: number): string => decimal(razon, razon < 10 ? 1 : 0).replace(/,0$/u, '');

function comparado(ahora: Lanzamiento, antes: Lanzamiento | null): string {
  if (antes?.programa.nombre !== ahora.programa.nombre) return '';
  const [trabajo, tiempo] = [ahora.cuentas / antes.cuentas, ahora.ciclos / antes.ciclos];
  const igual = Math.abs(tiempo - 1) < 0.02;
  if (trabajo === 1) {
    if (igual) return ' Es el mismo trabajo que antes, en el mismo tiempo.';
    return ` Es el mismo trabajo que antes, en ${vecesMas(Math.max(tiempo, 1 / tiempo))} veces ${tiempo > 1 ? 'más' : 'menos'} tiempo.`;
  }
  const cuanto = `Hay ${decimal(Math.max(trabajo, 1 / trabajo), 2).replace(/,?0+$/u, '')} veces ${trabajo > 1 ? 'más' : 'menos'} trabajo que antes`;
  return igual
    ? ` ${cuanto}, y tarda lo mismo.`
    : ` ${cuanto}, y tarda ${vecesMas(Math.max(tiempo, 1 / tiempo))} veces ${tiempo > 1 ? 'más' : 'menos'}.`;
}

function elFinal({ lanzamiento, antes }: Extract<SucesoDeOcupacion, { tipo: 'final' }>): string {
  const { ciclos, turnos } = lanzamiento;
  return `Todos los bloques han acabado en el ciclo ${decimal(ciclos, 0)}. Salen ${decimal(ritmoDe(lanzamiento), 2)} cuentas por ciclo, de 4 posibles. ${elFreno(turnos)}${comparado(lanzamiento, antes)}`;
}

export function narrar(suceso: SucesoDeOcupacion): Narracion {
  switch (suceso.tipo) {
    case 'cambia':
      return { texto: loQueCambia(suceso), piezas: [suceso.que === 'mandar' ? 'sm' : 'programa'] };
    case 'ciclo':
      return { texto: enUnCiclo(suceso.turnos), piezas: ['sm'] };
    case 'acaban':
      return { texto: acaban(suceso), piezas: ['sm'] };
    case 'final':
      return { texto: elFinal(suceso), piezas: ['sm', 'hechos'] };
    case 'no-procede':
      return { texto: negativa(suceso) };
  }
}

function negativa({ porque, programa }: Extract<SucesoDeOcupacion, { tipo: 'no-procede' }>): string {
  switch (porque) {
    case 'no-existe':
      return 'Ese kernel no está medido, y la mesa solo enseña los que sí lo están.';
    case 'ya-esta':
      return 'Ya estaba así.';
    case 'con-tope':
      return `Este kernel está compilado con un tope de ${String(programa.tope)} registros, y no puede usar más.`;
    case 'no-hay-tantos':
      return `Un hilo puede usar entre 1 y ${String(MAS_REGISTROS)} registros.`;
    case 'hacen-falta':
      return `Con menos de ${String(compilado(programa).registros)} registros no le cabe lo que tiene que recordar.`;
    case 'no-tantos-bloques':
      return `En esta mesa se le mandan al SM entre 1 y ${String(BLOQUES)} bloques.`;
    case 'ha-acabado':
      return 'Todos los bloques han acabado ya. Mándale otra vez trabajo, o cambia algo.';
  }
}

export function anunciar(accion: AccionDeOcupacion, { registros, bloques }: Puesto): string {
  switch (accion.tipo) {
    case 'poner':
      return `Pon otro kernel: ${minuscula(titulo(accion.programa))}`;
    case 'registros':
      return `Haz que cada hilo use ${String(accion.registros)} registros en vez de ${String(registros)}`;
    case 'mandar':
      return accion.bloques === bloques
        ? 'Vuelve a mandarle los mismos bloques'
        : `Mándale ${cuantos(accion.bloques, 'bloque', 'bloques')} al SM`;
    case 'seguir':
      return {
        'un-ciclo': 'Deja pasar un ciclo',
        'un-bloque': 'Sigue hasta que acabe un bloque',
        'el-final': 'Sigue hasta que acaben todos los bloques',
      }[accion.hasta];
  }
}

export const idDeHecho = ({ programa, registros, bloques }: Puesto, n: number): string =>
  `hecho-${String(n)}-${claveDe(programa)}-${String(registros)}-${String(bloques)}`;

/** Registros de cada parte del SM. */
export const POR_PARTE = ADA.registros / ADA.partes;
