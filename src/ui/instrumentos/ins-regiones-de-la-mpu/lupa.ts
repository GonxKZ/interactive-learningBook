/** Los bytes de alrededor de donde empieza la pantalla, uno a uno, y por dónde va el programa. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Configuracion, Estado, Suceso } from '#dominio/instrumentos/ins-regiones-de-la-mpu/estado.ts';
import { estropeadas, leer } from '#dominio/instrumentos/ins-regiones-de-la-mpu/memoria.ts';
import {
  BYTES_DE_CAJA,
  BYTES_DE_PARTICULA,
  contiene,
  FIN_DE_SRAM,
  principioDeLosPuntos,
  SRAM,
  tramosDe,
} from '#dominio/instrumentos/ins-regiones-de-la-mpu/programa.ts';
import type { Tramo } from '#dominio/instrumentos/ins-regiones-de-la-mpu/programa.ts';

export type Dueno = 'caja' | 'quietas' | 'region' | 'libre' | 'sin-memoria';

export interface Renglon {
  readonly desde: number;
  /** Dos cifras por byte; dos puntos medios si no se sabe y nada si ahí no hay memoria. */
  readonly bytes: readonly string[];
  readonly duenos: readonly Dueno[];
  readonly nombre: string;
  /** En qué columna de la primera fila de la pantalla empieza; `null` si queda por debajo de la pantalla. */
  readonly columna: number | null;
}

/** Lo que mide una partícula, y también un renglón. */
const POR_RENGLON = BYTES_DE_PARTICULA;
const RENGLONES = 10;
/** Las partículas se señalan de ocho en ocho, como en el motor. */
const POR_GRUPO = 8;

function duenoDe(configuracion: Configuracion, direccion: number): Dueno {
  const { guardia } = configuracion;
  const { caja, quietas } = tramosDe(configuracion);
  if (guardia !== null && contiene({ desde: guardia.base, cuantos: guardia.tamano }, direccion))
    return 'region';
  if (direccion < SRAM || direccion >= FIN_DE_SRAM) return 'sin-memoria';
  if (contiene(caja, direccion)) return 'caja';
  return contiene(quietas, direccion) ? 'quietas' : 'libre';
}

const particulaEn = ({ caja }: Configuracion, direccion: number): number =>
  Math.floor((direccion - caja) / BYTES_DE_PARTICULA);

/** La partícula de cada uno de los bytes del renglón que son de la caja. */
const particulasDe = (
  configuracion: Configuracion,
  { desde, duenos }: Pick<Renglon, 'desde' | 'duenos'>,
): readonly number[] =>
  duenos.flatMap((dueno, lugar) => (dueno === 'caja' ? [particulaEn(configuracion, desde + lugar)] : []));

/** El primer número de su grupo de ocho partículas, o `null` si en el renglón no hay ninguna. */
export function grupoDe(
  configuracion: Configuracion,
  { desde, duenos }: Omit<Renglon, 'nombre'>,
): number | null {
  const [primera] = particulasDe(configuracion, { desde, duenos });
  return primera === undefined ? null : Math.floor(primera / POR_GRUPO) * POR_GRUPO;
}

const NOMBRES: Readonly<Record<Exclude<Dueno, 'caja' | 'libre'>, string>> = {
  quietas: 'quietas',
  region: 'región 0',
  'sin-memoria': 'no hay memoria',
};

function nombreDe(configuracion: Configuracion, { desde, duenos }: Omit<Renglon, 'nombre'>): string {
  const particulas = particulasDe(configuracion, { desde, duenos });
  const [primera, ultima] = [particulas[0], particulas.at(-1)];
  const deCaja =
    primera === undefined || ultima === undefined
      ? []
      : [
          primera === ultima
            ? `partícula ${primera}`
            : `partículas ${primera} ${ultima - primera === 1 ? 'y' : 'a'} ${ultima}`,
        ];
  const otros = [...new Set(duenos)].flatMap((dueno) =>
    dueno === 'caja' || dueno === 'libre' ? [] : [NOMBRES[dueno]],
  );
  const suyos = [...deCaja, ...otros];
  return suyos.length === 0 ? `${duenos.length} bytes libres` : suyos.join(' y ');
}

type SinNombre = Omit<Renglon, 'nombre'>;

/** Qué hace que dos renglones seguidos se junten en uno: que en los dos haya lo mismo. */
function clase(configuracion: Configuracion, renglon: SinNombre): string | null {
  const [primero] = renglon.duenos;
  if (primero === undefined || renglon.duenos.some((dueno) => dueno !== primero)) return null;
  if (primero === 'quietas') return null;
  return `${primero} ${String(renglon.columna === null)} ${String(grupoDe(configuracion, renglon))}`;
}

/** Los renglones, con lo más alto arriba. Los que tienen dentro lo mismo van juntos. */
export function lupaDe({ configuracion, sram }: Estado): readonly Renglon[] {
  const puntos = principioDeLosPuntos(configuracion.pila);
  const sueltos = Array.from({ length: RENGLONES }, (_, cual): SinNombre => {
    const desde = puntos + (cual - 1) * POR_RENGLON;
    const direcciones = Array.from({ length: POR_RENGLON }, (__, lugar) => desde + lugar);
    return {
      desde,
      bytes: direcciones.map((direccion) => (direccion < SRAM ? '' : leer(sram, direccion, 1))),
      duenos: direcciones.map((direccion) => duenoDe(configuracion, direccion)),
      columna: desde < puntos ? null : desde - puntos,
    };
  });
  const juntos: SinNombre[] = [];
  for (const [cual, renglon] of sueltos.entries()) {
    const anterior = juntos.at(-1);
    const suya = clase(configuracion, renglon);
    const primeraDeLaCaja =
      renglon.duenos[0] === 'caja' && clase(configuracion, sueltos[cual - 2] ?? renglon) !== suya;
    if (
      anterior === undefined ||
      suya === null ||
      clase(configuracion, anterior) !== suya ||
      primeraDeLaCaja
    ) {
      juntos.push(renglon);
      continue;
    }
    juntos[juntos.length - 1] = {
      ...anterior,
      bytes: [...anterior.bytes, ...renglon.bytes],
      duenos: [...anterior.duenos, ...renglon.duenos],
    };
  }
  return juntos.map((renglon) => ({ ...renglon, nombre: nombreDe(configuracion, renglon) })).reverse();
}

/** Los bytes en los que se ha escrito en este paso, aunque se haya escrito lo mismo que había. */
export function loEscrito({
  estado,
  anterior,
  sucesos,
}: {
  readonly estado: Estado;
  readonly anterior: Estado | null;
  readonly sucesos: readonly Suceso[];
}): readonly Tramo[] {
  const { caja, quietas, registros } = tramosDe(estado.configuracion);
  return sucesos.flatMap((suceso): readonly Tramo[] => {
    switch (suceso.tipo) {
      case 'llena':
        return [
          { desde: caja.desde, cuantos: Math.min(BYTES_DE_CAJA, suceso.particulas * BYTES_DE_PARTICULA) },
        ];
      case 'guarda':
        return [registros];
      case 'borra':
        return [{ desde: suceso.desde, cuantos: suceso.cuantos }];
      case 'cuenta':
        return [quietas];
      case 'dibuja':
        return anterior === null ? [] : losQueCambian(anterior.sram, estado.sram);
      case 'falla':
      case 'coloca':
      case 'pone-region':
      case 'quita-region':
      case 'rechaza':
      case 'acabado':
        return [];
    }
  });
}

/** Un tramo por cada racha de bytes que ya no son los que eran. */
function losQueCambian(antes: string, ahora: string): readonly Tramo[] {
  const tramos: Tramo[] = [];
  for (let direccion = SRAM; direccion < FIN_DE_SRAM; direccion++) {
    if (leer(antes, direccion, 1) === leer(ahora, direccion, 1)) continue;
    const ultimo = tramos.at(-1);
    if (ultimo !== undefined && ultimo.desde + ultimo.cuantos === direccion) {
      tramos[tramos.length - 1] = { desde: ultimo.desde, cuantos: ultimo.cuantos + 1 };
    } else tramos.push({ desde: direccion, cuantos: 1 });
  }
  return tramos;
}

export interface PasoDelPrograma {
  readonly fase: Estado['fase']['tipo'];
  readonly de: 'main' | 'dibujar';
  readonly nombre: string;
  readonly como: 'espera' | 'a medias' | 'hecho' | 'falla';
}

const PASOS = [
  { fase: 'llenar', de: 'main', nombre: 'llena' },
  { fase: 'guardar', de: 'dibujar', nombre: 'guarda' },
  { fase: 'borrar', de: 'dibujar', nombre: 'borra' },
  { fase: 'dibujar', de: 'dibujar', nombre: 'pinta' },
  { fase: 'contar', de: 'main', nombre: 'cuenta' },
] as const;

/** Si ya ha escrito algo de lo que escribe en esta fase. */
function aMedias({ fase, configuracion }: Estado): boolean {
  if (fase.tipo === 'borrar') return fase.desde > principioDeLosPuntos(configuracion.pila);
  return fase.tipo === 'dibujar' && fase.desde > 0;
}

/** Los cinco pasos del programa. En el que falla se queda parado. */
export function pasosDelPrograma(estado: Estado): readonly PasoDelPrograma[] {
  const { fase, fallo } = estado;
  const actual = fase.tipo === 'fin' ? PASOS.length : PASOS.findIndex((paso) => paso.fase === fase.tipo);
  return PASOS.map((paso, lugar) => ({
    ...paso,
    como:
      lugar < actual
        ? 'hecho'
        : lugar > actual
          ? 'espera'
          : fallo !== null
            ? 'falla'
            : aMedias(estado)
              ? 'a medias'
              : 'espera',
  }));
}

export interface RenglonConPieza extends Renglon {
  /** La pieza que se toca en este renglón, o `null` si no hay ninguna o ya está en otro trozo. */
  readonly pieza: IdPieza | null;
  /** Si alguna de sus partículas ya no es la que puso `main`. */
  readonly mal: boolean;
}

function piezaDe(configuracion: Configuracion, renglon: Renglon): IdPieza | null {
  const grupo = grupoDe(configuracion, renglon);
  if (grupo !== null) return `particulas-${grupo}`;
  if (renglon.duenos.includes('quietas')) return 'quietas';
  return renglon.duenos.includes('region') ? 'region-0' : null;
}

/**
 * Los renglones con su pieza. Una región puede partir en dos un grupo de partículas, y una pieza está en un solo sitio:
 * se queda con el trozo de más abajo, que es el que primero se escribe.
 */
export function conSuPieza(estado: Estado): readonly RenglonConPieza[] {
  const { configuracion } = estado;
  const cambiadas = new Set(estropeadas(estado));
  const usadas = new Set<IdPieza>();
  let anterior: IdPieza | null = null;
  const deAbajoArriba: RenglonConPieza[] = [];
  for (const renglon of lupaDe(estado).toReversed()) {
    const suya = piezaDe(configuracion, renglon);
    const repetida: boolean = suya !== null && usadas.has(suya) && suya !== anterior;
    if (suya !== null) usadas.add(suya);
    anterior = repetida ? null : suya;
    deAbajoArriba.push({
      ...renglon,
      pieza: anterior,
      mal: particulasDe(configuracion, renglon).some((numero) => cambiadas.has(numero)),
    });
  }
  return deAbajoArriba.reverse();
}

/** Lo que está en la lupa se ve ahí. Los demás grupos están en la caja, y las demás filas, en la pantalla. */
export function guardadaEn(id: IdPieza, estado: Estado): IdPieza | null {
  if (id.startsWith('fila-')) return id === 'fila-0' ? null : 'puntos';
  if (!id.startsWith('particulas-')) return null;
  return conSuPieza(estado).some(({ pieza }) => pieza === id) ? null : 'caja';
}
