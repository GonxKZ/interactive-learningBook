/**
 * Las piezas de la mesa `ocupacion`.
 *
 *   programa           el kernel, con los registros que gasta
 *   sm                 el SM, y dentro:
 *     parte-0 … 3        cada parte, con su planificador y sus registros, y dentro sus warps
 *       warp-7             un warp que ha entrado, y dentro lo que tiene en los registros
 *         resultado-7-2      uno de los resultados de un kernel de cadenas
 *         resultados-7       los de una tesela, juntos
 *         numeros-7          los números de A y de B que tiene pedidos
 *     memoria            la memoria compartida
 *     fuera              los bloques que no han entrado todavía
 *   hechos             los lanzamientos que han llegado al final, y dentro cada uno
 */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { bytes, decimal, porcentaje } from '../comun/cifras.ts';
import { ADA } from './almacen.ts';
import { ritmoDe } from './lanzamiento.ts';
import type { Lanzamiento, Puesto } from './lanzamiento.ts';
import { compartidaDe, repartoDe, trabajoDe } from './programa.ts';
import { ESPERA, POR_PARTE, cuantos, idDeHecho, queHace, titulo } from './textos.ts';
import { PARTES, TIEMPOS, proxima } from './turnos.ts';
import type { EnMarcha, Trabajo } from './turnos.ts';

interface Vista extends Puesto {
  readonly sm: EnMarcha;
  readonly hechos: readonly Lanzamiento[];
}

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'observacion' });

export const raices = (): readonly IdPieza[] => ['programa', 'sm', 'hechos'];

const pieza = (
  datos: Pick<PiezaViva, 'id' | 'padre' | 'nombre' | 'valor' | 'explicacion'> & Partial<PiezaViva>,
): PiezaViva => ({ partes: [], relaciones: [], ...datos });

/** ¿Está el bloque dentro del SM, con sus registros? */
const estaDentro = ({ sm }: Vista, bloque: number): boolean =>
  bloque < sm.entrados && sm.acaban[bloque] === null;

const dentro = (vista: Vista): readonly number[] =>
  vista.sm.acaban.flatMap((_, bloque) => (estaDentro(vista, bloque) ? [bloque] : []));

function elPrograma(vista: Vista): PiezaViva {
  const { programa, registros } = vista;
  const { filas, columnas } = trabajoDe(programa);
  const { porWarp, warps } = repartoDe(programa, registros);
  return pieza({
    id: 'programa',
    padre: null,
    nombre: 'El kernel',
    valor: titulo(programa),
    explicacion: `${queHace(programa)} Una cuenta es una multiplicación con suma, y la lanza un warp para sus 32 hilos a la vez.`,
    cifras: [
      cifra('Registros de cada hilo', String(registros)),
      cifra('Registros de cada warp', decimal(porWarp, 0)),
      cifra('Resultados que guarda cada hilo', String(filas * columnas)),
      cifra('Warps que caben en un SM', String(warps)),
    ],
    relaciones: [
      {
        tipo: 'controla',
        hacia: 'sm',
        explicacion: 'Sus registros deciden cuántos warps entran a la vez.',
      },
    ],
  });
}

function elSm(vista: Vista): PiezaViva {
  const { sm, bloques } = vista;
  const warps = dentro(vista).length * PARTES;
  return pieza({
    id: 'sm',
    padre: null,
    nombre: 'Un SM',
    ingles: 'streaming multiprocessor',
    valor: `Ciclo ${decimal(sm.ciclo, 0)}, con ${cuantos(warps, 'warp', 'warps')} dentro`,
    explicacion:
      'Tiene cuatro partes iguales, y en cada una un planificador, 32 unidades de cálculo y la cuarta parte de los registros. Los warps de un bloque se reparten entre las cuatro, y ninguno cambia de sitio hasta que acaba.',
    cifras: [
      cifra('Bloques que tiene que hacer', String(bloques)),
      cifra('Cuentas lanzadas', decimal(sm.lanzadas.cuenta, 0)),
    ],
    partes: [...Array.from({ length: PARTES }, (_, parte) => `parte-${String(parte)}`), 'memoria', 'fuera'],
  });
}

function unaParte(vista: Vista, parte: number): PiezaViva | null {
  const { sm, programa, registros } = vista;
  const suyos = sm.partes[parte];
  if (suyos === undefined) return null;
  const bloques = dentro(vista);
  const { porWarp } = repartoDe(programa, registros);
  const turno = sm.ultimos.at(-1)?.[parte];
  const valor = ((): string => {
    if (turno === undefined) return 'Todavía no ha lanzado nada';
    return 'espera' in turno
      ? `Ha perdido el último ciclo: ${ESPERA[turno.espera]}`
      : `Ha lanzado una instrucción del warp ${String(turno.warp)}`;
  })();
  return pieza({
    id: `parte-${String(parte)}`,
    padre: 'sm',
    nombre: `Parte ${String(parte)} del SM`,
    valor,
    explicacion:
      'Su planificador mira en cada ciclo qué warps tienen lista la próxima instrucción y lanza la del bloque que entró antes. Si no hay ninguna, el ciclo se pierde.',
    cifras: [
      cifra('Registros ocupados', `${decimal(bloques.length * porWarp, 0)} de ${decimal(POR_PARTE, 0)}`),
      ...(sm.ciclo === 0
        ? []
        : [cifra('Ciclos en los que ha lanzado algo', porcentaje(suyos.lanza / sm.ciclo))]),
    ],
    partes: bloques.map((bloque) => `warp-${String(bloque * PARTES + parte)}`),
  });
}

/** De los warps de una parte que podrían lanzar algo ahora, el del bloque que entró antes. */
function elPrimero(vista: Vista, trabajo: Trabajo, parte: number): number | undefined {
  return dentro(vista)
    .map((bloque) => bloque * PARTES + parte)
    .find((n) => (proxima(vista.sm, trabajo, TIEMPOS, n)?.en ?? Number.POSITIVE_INFINITY) <= vista.sm.ciclo);
}

const QUE_ESPERA = {
  cuenta: 'Espera el resultado de su cuenta anterior',
  lectura: 'Espera un número de la memoria',
  cola: 'Espera a que la memoria admita su petición',
} as const;

function unWarp(vista: Vista, n: number): PiezaViva | null {
  const { sm, programa, registros } = vista;
  const [parte, bloque] = [n % PARTES, Math.floor(n / PARTES)];
  const warp = sm.warps[n];
  if (warp === undefined || !estaDentro(vista, bloque)) return null;
  const trabajo = trabajoDe(programa);
  const id = `warp-${String(n)}`;
  const siguiente = proxima(sm, trabajo, TIEMPOS, n);
  const primero = elPrimero(vista, trabajo, parte);
  const { valor, relaciones } = ((): Pick<PiezaViva, 'valor' | 'relaciones'> => {
    if (siguiente === null) return { valor: 'Ha acabado, y espera al resto de su bloque', relaciones: [] };
    const { en, por, instruccion } = siguiente;
    if (en <= sm.ciclo) {
      if (primero === n || primero === undefined) return { valor: 'Está listo', relaciones: [] };
      const antes: RelacionViva = {
        tipo: 'espera',
        hacia: `warp-${String(primero)}`,
        explicacion: 'También está listo, y su bloque entró antes. El planificador lo atiende primero.',
      };
      return { valor: 'Está listo, pero hay otro antes', relaciones: [antes] };
    }
    const suyo =
      programa.nombre === 'cadenas'
        ? `resultado-${String(n)}-${String(instruccion.cual)}`
        : `resultados-${String(n)}`;
    return {
      valor: QUE_ESPERA[por],
      relaciones: [
        por === 'cuenta'
          ? {
              tipo: 'espera',
              hacia: suyo,
              explicacion: 'La próxima cuenta parte de ese resultado, y no está todavía.',
            }
          : {
              tipo: 'espera',
              hacia: 'memoria',
              explicacion: 'Lo que necesita para seguir se lo tiene que dar ella.',
            },
      ],
    };
  })();
  const { filas, columnas, pasos } = trabajo;
  const hechas = cuentasHechas(vista, n);
  return pieza({
    id,
    padre: `parte-${String(parte)}`,
    nombre: `Warp ${String(n)}`,
    valor,
    explicacion: `Treinta y dos hilos del bloque ${String(bloque)}. Mientras está dentro tiene sus registros reservados, los use o no.`,
    cifras: [
      cifra('Cuentas hechas', `${String(hechas)} de ${String(filas * columnas * pasos)}`),
      cifra('Registros', decimal(repartoDe(programa, registros).porWarp, 0)),
    ],
    partes:
      programa.nombre === 'cadenas'
        ? warp.tabla.map((_, k) => `resultado-${String(n)}-${String(k)}`)
        : [`resultados-${String(n)}`, `numeros-${String(n)}`],
    relaciones,
  });
}

/** Las cuentas que ha lanzado ya un warp. */
function cuentasHechas({ sm, programa }: Vista, n: number): number {
  const { filas, columnas, derramados, pasos, lee } = trabajoDe(programa);
  const lanzadas = sm.warps[n]?.lanzadas ?? 0;
  if (!lee) return lanzadas;
  let hechas = 0;
  // Se cuentan recorriendo el programa: entre ellas hay lecturas y resultados que van y vienen.
  const siguiente = proxima(sm, { filas, columnas, derramados, pasos, lee }, TIEMPOS, n);
  if (siguiente === null) return filas * columnas * pasos;
  const { clase, paso, cual } = siguiente.instruccion;
  const cuentas = filas * columnas;
  if (clase === 'cuenta') hechas = paso * cuentas + cual;
  else if (clase === 'recupera') hechas = paso * cuentas;
  else if (clase === 'guarda') hechas = (paso + 1) * cuentas;
  else if (paso > 0) {
    // Una lectura del paso siguiente va detrás de la última cuenta que le deja sitio.
    hechas = (paso - 1) * cuentas + Math.ceil(((cual + 1) * cuentas) / (filas + columnas));
  }
  return hechas;
}

const llega = (en: number, ciclo: number): string =>
  en <= ciclo ? 'Listo' : `Llega en ${cuantos(Math.ceil(en - ciclo), 'ciclo', 'ciclos')}`;

function unResultado(vista: Vista, n: number, k: number): PiezaViva | null {
  const en = vista.sm.warps[n]?.tabla[k];
  if (en === undefined || vista.programa.nombre !== 'cadenas' || !estaDentro(vista, Math.floor(n / PARTES)))
    return null;
  return pieza({
    id: `resultado-${String(n)}-${String(k)}`,
    padre: `warp-${String(n)}`,
    nombre: `Resultado ${String(k)} del warp ${String(n)}`,
    valor: llega(en, vista.sm.ciclo),
    explicacion: `Está en un registro de cada hilo. La cuenta que lo escribe tarda ${String(TIEMPOS.cuenta)} ciclos, y hasta entonces no se puede usar en la siguiente.`,
  });
}

function losResultados(vista: Vista, n: number): PiezaViva | null {
  const warp = vista.sm.warps[n];
  if (warp === undefined || vista.programa.nombre !== 'tesela' || !estaDentro(vista, Math.floor(n / PARTES)))
    return null;
  const { derramados } = trabajoDe(vista.programa);
  const deCamino = warp.tabla.filter((en) => en > vista.sm.ciclo).length;
  return pieza({
    id: `resultados-${String(n)}`,
    padre: `warp-${String(n)}`,
    nombre: `Los resultados del warp ${String(n)}`,
    valor:
      deCamino === 0
        ? `${String(warp.tabla.length)} listos`
        : `${String(warp.tabla.length - deCamino)} listos y ${String(deCamino)} de camino`,
    explicacion:
      derramados === 0
        ? 'Los guarda cada hilo en sus registros, y a cada uno le suma algo en cada paso.'
        : 'No todos caben en los registros. Los que faltan están en la memoria de la tarjeta: en cada paso se traen, se les suma lo que toca y se vuelven a guardar.',
    cifras: derramados === 0 ? [] : [cifra('No caben en los registros', String(derramados))],
  });
}

function losNumeros(vista: Vista, n: number): PiezaViva | null {
  const warp = vista.sm.warps[n];
  if (warp === undefined || vista.programa.nombre !== 'tesela' || !estaDentro(vista, Math.floor(n / PARTES)))
    return null;
  const deCamino = warp.leidos.filter((en) => en > vista.sm.ciclo).length;
  return pieza({
    id: `numeros-${String(n)}`,
    padre: `warp-${String(n)}`,
    nombre: `Los números que multiplica el warp ${String(n)}`,
    valor: deCamino === 0 ? 'Ninguno viene de camino' : `${cuantos(deCamino, 'viene', 'vienen')} de camino`,
    explicacion:
      'Uno de A por cada fila de la tesela y uno de B por cada columna. Mientras hace las cuentas de un paso ya va pidiendo los del siguiente, para no tener que esperarlos.',
    relaciones: [
      {
        tipo: 'necesita',
        hacia: 'memoria',
        explicacion: `Un número tarda ${String(TIEMPOS.lectura)} ciclos en llegar desde que lo atiende.`,
      },
    ],
  });
}

function laMemoria(vista: Vista): PiezaViva {
  const { sm, programa } = vista;
  const { lee, recupera, guarda } = sm.lanzadas;
  const pendiente = Math.max(0, Math.ceil(sm.memoriaLibre - sm.ciclo));
  const ocupada = dentro(vista).length * (compartidaDe(programa) + ADA.reservada);
  return pieza({
    id: 'memoria',
    padre: 'sm',
    nombre: 'La memoria compartida',
    valor:
      pendiente === 0
        ? 'No tiene nada pendiente'
        : `Tiene trabajo para ${cuantos(pendiente, 'ciclo', 'ciclos')}`,
    explicacion:
      'Hay una para las cuatro partes, y atiende una petición de un warp cada 2 ciclos. Cuando tiene muchas pendientes no admite más. Los resultados que no caben en los registros no se guardan aquí, sino en la memoria de la tarjeta, pero van por el mismo camino. Traer uno cuesta lo mismo que leer. Guardarlo cuesta más, porque sale del SM.',
    cifras: [
      cifra('Peticiones atendidas', decimal(lee + recupera + guarda, 0)),
      cifra('Ocupada por los bloques', `${bytes(ocupada)} de ${bytes(ADA.compartida)}`),
    ],
  });
}

function losDeFuera({ sm, bloques }: Vista): PiezaViva {
  const esperan = bloques - sm.entrados;
  return pieza({
    id: 'fuera',
    padre: 'sm',
    nombre: 'Los que esperan fuera',
    valor: esperan === 0 ? 'Nadie' : cuantos(esperan, 'bloque', 'bloques'),
    explicacion:
      'Un bloque no entra hasta que haya registros para sus cuatro warps. Entra cuando otro acaba, y mientras espera no ocupa nada.',
  });
}

function losHechos({ hechos }: Vista): PiezaViva {
  return pieza({
    id: 'hechos',
    padre: null,
    nombre: 'Lo que han tardado',
    valor:
      hechos.length === 0 ? 'Nada ha acabado todavía' : cuantos(hechos.length, 'lanzamiento', 'lanzamientos'),
    explicacion: 'Un renglón por cada vez que el SM ha acabado todos sus bloques.',
    partes: hechos.map(idDeHecho),
  });
}

function unHecho({ hechos }: Vista, id: IdPieza): PiezaViva | null {
  const hecho = hechos.find((uno, n) => idDeHecho(uno, n) === id);
  if (hecho === undefined) return null;
  const { programa, registros, bloques, ciclos } = hecho;
  const caben = repartoDe(programa, registros).bloques;
  return pieza({
    id,
    padre: 'hechos',
    nombre: titulo(programa),
    valor: `${decimal(ciclos, 0)} ciclos`,
    explicacion: `${cuantos(bloques, 'bloque', 'bloques')} de 4 warps, desde que salió el primero hasta que acabó el último.`,
    cifras: [
      cifra('Registros de cada hilo', String(registros)),
      cifra('Warps a la vez', String(Math.min(bloques, caben) * PARTES)),
      cifra('Cuentas por ciclo', decimal(ritmoDe(hecho), 2)),
    ],
  });
}

/** Las piezas que llevan en el nombre cuál son: una parte, un warp, lo que guarda o un lanzamiento acabado. */
function unaDeVarias(vista: Vista, id: IdPieza): PiezaViva | null {
  const [clase = '', ...resto] = id.split('-');
  const [n = Number.NaN, k = Number.NaN] = resto.map(Number);
  switch (clase) {
    case 'parte':
      return unaParte(vista, n);
    case 'warp':
      return unWarp(vista, n);
    case 'resultado':
      return unResultado(vista, n, k);
    case 'resultados':
      return losResultados(vista, n);
    case 'numeros':
      return losNumeros(vista, n);
    default:
      return unHecho(vista, id);
  }
}

export function examinar(vista: Vista, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'programa':
      return elPrograma(vista);
    case 'sm':
      return elSm(vista);
    case 'memoria':
      return laMemoria(vista);
    case 'fuera':
      return losDeFuera(vista);
    case 'hechos':
      return losHechos(vista);
    default: {
      const suya = unaDeVarias(vista, id);
      // «warp-3-9» no es ninguna pieza, aunque empiece como una.
      return suya?.id === id ? suya : null;
    }
  }
}
