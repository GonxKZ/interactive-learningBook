/**
 * Lo que viaja en cada paso: la dirección va del programa a la caché, las líneas suben de la memoria o bajan a ella,
 * y al núcleo llega solo el dato que ha pedido. Cada cosa sale de una pieza que ya estaba y llega a una que está.
 */
import { examinar } from '#dominio/laboratorios/lab02/cache/piezas.ts';
import type { EstadoDeMesa, SucesoDeMesa } from '#dominio/laboratorios/lab02/cache/tipos.ts';
import type { SucesoDeCache } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { callesDe, datoPedido, direccionDe, peticionVisible, textoDe } from './geometria.ts';
import type { Calle } from './geometria.ts';

interface Paso {
  readonly anterior: EstadoDeMesa;
  readonly estado: EstadoDeMesa;
}

/** De los nombres que puede tener algo, el primero que existe. Con muchos datos, una línea no se abre. */
const elQueHaya = (estado: EstadoDeMesa, ...ids: readonly IdPieza[]): IdPieza | null =>
  ids.find((id) => examinar(estado, id) !== null) ?? null;

function viaje(
  { anterior, estado }: Paso,
  desde: readonly IdPieza[],
  hacia: readonly IdPieza[],
  que: string,
  tramo?: readonly [number, number],
): readonly Viaje[] {
  const [sale, llega] = [elQueHaya(anterior, ...desde), elQueHaya(estado, ...hacia)];
  if (sale === null || llega === null) return [];
  return [{ desde: sale, hacia: llega, que, ...(tramo === undefined ? {} : { tramo }) }];
}

/** Dónde está el dato pedido dentro de una copia: en su casilla o, si la línea no se abre, en la línea. */
const enLaCopia = (
  { prefijo }: Calle,
  nivel: number,
  linea: number,
  dato: number | null,
): readonly IdPieza[] => {
  const copia = `${prefijo}nivel-${nivel + 1}/copia-${linea}`;
  return [...(dato === null ? [] : [`${copia}/dato-${dato}`]), copia];
};

const enLaMemoria = ({ prefijo }: Calle, linea: number, dato: number | null): readonly IdPieza[] => {
  const suya = `${prefijo}memoria/linea-${linea}`;
  return [...(dato === null ? [] : [`${suya}/dato-${dato}`]), suya, `${prefijo}memoria`];
};

/** Lo que ha leído o escrito el último acceso, como se escribe en el dibujo. */
function loPedido(calle: Calle): string {
  const { ultimo } = calle.carril;
  const valor = ultimo?.leido ?? ultimo?.peticion.valor ?? null;
  const celda = ultimo?.peticion.celda ?? null;
  return valor === null || celda === null ? 'un byte' : textoDe(calle, celda, valor);
}

const nombreDeLinea = (linea: number): string => `línea ${linea}`;

/** Un movimiento suelto. */
function deUnMovimiento(paso: Paso, calle: Calle, movimiento: SucesoDeCache): readonly Viaje[] {
  const { prefijo } = calle;
  const peticion = peticionVisible(calle);
  const dato = peticion?.celda ?? null;
  const camino = (nivel: number, linea: number): readonly IdPieza[] => [
    `${prefijo}nivel-${nivel}/copia-${linea}`,
    `${prefijo}nivel-${nivel}/escritura-${linea}`,
  ];
  switch (movimiento.tipo) {
    case 'consulta': {
      const { nivel, linea, via, para } = movimiento;
      if (via === null || para !== 'leer') return [];
      const sale = enLaCopia(calle, nivel, linea, nivel === 0 ? dato : null);
      if (nivel > 0) return viaje(paso, sale, camino(nivel, linea), nombreDeLinea(linea));
      return viaje(paso, sale, [`${prefijo}dato-pedido`], datoPedido(calle) ?? 'un byte');
    }
    case 'relleno': {
      const { nivel, linea, desde } = movimiento;
      return desde === 'memoria'
        ? viaje(
            paso,
            enLaMemoria(calle, linea, null),
            enLaCopia(calle, nivel, linea, null),
            nombreDeLinea(linea),
          )
        : [];
    }
    case 'escritura':
      return movimiento.nivel === 0
        ? viaje(
            paso,
            [`${prefijo}nucleo`],
            enLaCopia(calle, 0, movimiento.linea, dato),
            dato === null ? 'un byte' : textoDe(calle, dato, peticion?.valor ?? 0),
          )
        : [];
    case 'envio': {
      const { nivel, linea, hacia, motivo } = movimiento;
      if (hacia !== 'memoria') return [];
      const sale =
        motivo === 'expulsion'
          ? camino(nivel + 1, linea)
          : [...camino(nivel, linea), `${prefijo}nivel-${nivel + 1}/copia-${linea}`, `${prefijo}nucleo`];
      return viaje(paso, sale, enLaMemoria(calle, linea, null), nombreDeLinea(linea));
    }
    case 'fin':
      return viaje(paso, [`${prefijo}dato-pedido`], [`${prefijo}nucleo`], loPedido(calle));
    case 'eleccion':
    case 'expulsion':
    case 'invalidacion':
    case 'subida':
      return [];
  }
}

/** Las líneas que se ven moverse en una vuelta del bucle, como mucho. */
const LINEAS_A_LA_VEZ = 8;

/** Un acceso entero o una vuelta: primero bajan las que salen, después suben las que entran y al final va el dato. */
function deUnAcceso(paso: Paso, calle: Calle, { tipo, movimientos }: SucesoDeMesa): readonly Viaje[] {
  const { prefijo, carril } = calle;
  const bajan = movimientos.filter((suceso) => suceso.tipo === 'envio' && suceso.hacia === 'memoria');
  const suben = movimientos.filter((suceso) => suceso.tipo === 'relleno' && suceso.desde === 'memoria');
  const deLinea = [...bajan, ...suben].slice(0, LINEAS_A_LA_VEZ).flatMap((suceso) => {
    if (suceso.tipo === 'envio') {
      const { nivel, linea } = suceso;
      const sale = [
        ...hastaElPrimero(nivel).flatMap((otro) => enLaCopia(calle, otro, linea, null)),
        `${prefijo}nucleo`,
      ];
      return viaje(paso, sale, enLaMemoria(calle, linea, null), nombreDeLinea(linea), [0, 0.45]);
    }
    if (suceso.tipo !== 'relleno') return [];
    const llega = [
      ...enLaCopia(calle, 0, suceso.linea, null),
      ...enLaCopia(calle, suceso.nivel, suceso.linea, null),
    ];
    return viaje(paso, enLaMemoria(calle, suceso.linea, null), llega, nombreDeLinea(suceso.linea), [0, 0.5]);
  });
  const peticion = carril.ultimo?.peticion;
  if (tipo === 'vuelta' || peticion === undefined) return deLinea;
  const linea = Math.floor(peticion.direccion / calle.configurado.cache.niveles[0].bytesPorLinea);
  const tramo = [deLinea.length === 0 ? 0 : 0.5, 0.9] as const;
  const copia = enLaCopia(calle, 0, linea, peticion.celda);
  // Si la línea no estaba, el dato sale de la vía a la que acaba de llegar.
  const sale = [...copia, ...movimientos.flatMap(viaDelPrimerNivel(calle)), `${prefijo}nivel-1`];
  return [
    ...deLinea,
    ...(peticion.tipo === 'lectura'
      ? viaje(paso, sale, [`${prefijo}nucleo`], loPedido(calle), tramo)
      : viaje(
          paso,
          [`${prefijo}nucleo`],
          [...copia, ...enLaMemoria(calle, linea, peticion.celda)],
          loPedido(calle),
          tramo,
        )),
  ];
}

/** Los niveles de donde puede salir una línea que baja desde uno: ese y los que tiene encima. */
const hastaElPrimero = (nivel: number): readonly number[] =>
  Array.from({ length: nivel + 1 }, (_, encima) => nivel - encima);

const viaDelPrimerNivel =
  ({ prefijo }: Calle) =>
  (suceso: SucesoDeCache): readonly IdPieza[] =>
    suceso.tipo === 'eleccion' && suceso.nivel === 0
      ? [`${prefijo}nivel-1/conjunto-${suceso.conjunto}/via-${suceso.via}`]
      : [];

export function viajes({
  sucesos,
  anterior,
  estado,
}: Paso & { readonly sucesos: readonly SucesoDeMesa[] }): readonly Viaje[] {
  const calles = callesDe(estado, anterior);
  const paso = { anterior, estado };
  return sucesos.flatMap((suceso) => {
    const calle = calles[suceso.carril ?? -1];
    if (calle === undefined) return [];
    switch (suceso.tipo) {
      case 'peticion': {
        const peticion = peticionVisible(calle);
        const linea = calle.preparado.pasos[calle.carril.empezados - 1]?.linea ?? 0;
        return peticion === null
          ? []
          : viaje(
              paso,
              [`${calle.prefijo}programa/linea-${linea + 1}`],
              [`${calle.prefijo}direccion`],
              direccionDe(calle, peticion).enHexadecimal,
            );
      }
      case 'movimiento':
        return suceso.movimientos.flatMap((movimiento) => deUnMovimiento(paso, calle, movimiento));
      case 'acceso':
      case 'vuelta':
        return deUnAcceso(paso, calle, suceso);
      case 'no-procede':
        return [];
    }
  });
}
