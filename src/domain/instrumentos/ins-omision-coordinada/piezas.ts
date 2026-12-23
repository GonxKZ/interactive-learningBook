import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { percentil, sinSalir, tarda } from './estado.ts';
import type { Cliente, Estado } from './estado.ts';

export const piezas = (): readonly IdPieza[] => ['servidor', 'peticiones', 'sin-salir', 'medidas'];

const COMO_PIDE: Readonly<Record<Cliente, string>> = {
  espera: 'El cliente no pide hasta que le contestan, y cuenta desde que pide.',
  'a-su-hora': 'El cliente pide cuando toca, le hayan contestado o no.',
  corrige: 'El cliente no pide hasta que le contestan, pero cuenta desde la hora que tocaba.',
};

const SIN_SALIR: Readonly<Record<Cliente, string>> = {
  espera: 'Tocaba hacerlas mientras el cliente esperaba. No se hacen después, y en las medidas no están.',
  'a-su-hora': 'Este cliente no se retrasa nunca.',
  corrige: 'El cliente va con retraso. Las hará seguidas en cuanto pueda, y cada una cuenta desde su hora.',
};

const PERCENTILES = [
  { nombre: 'p50', p: 50 },
  { nombre: 'p90', p: 90 },
  { nombre: 'la mayor', p: 100 },
] as const;

const cuantas = (n: number): string => (n === 1 ? '1 petición' : `${n} peticiones`);

function laPeticion({ peticiones }: Estado, id: string): PiezaViva | null {
  const cual = peticiones.findIndex((_, i) => id === `peticiones/peticion-${i + 1}`);
  const peticion = peticiones[cual];
  if (peticion === undefined) return null;
  const { desde, sale, empieza, vuelve } = peticion;
  const tocaba = sale > desde ? `Tocaba en el ms ${desde} y sale en el ${sale}.` : `Sale en el ms ${sale}.`;
  const espera =
    empieza > sale
      ? `El servidor se pone con ella en el ${empieza}`
      : 'El servidor se pone con ella al llegar';
  return {
    id,
    padre: 'peticiones',
    nombre: `La petición ${cual + 1}`,
    valor: `${tarda(peticion)} ms`,
    explicacion: `${tocaba} ${espera} y vuelve en el ${vuelve}.`,
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { configuracion, paradas, peticiones } = estado;
  if (id === 'servidor')
    return {
      id,
      padre: null,
      nombre: 'El servidor',
      valor:
        paradas.length === 0
          ? 'no se para'
          : `parado ${paradas.map(({ desde, hasta }) => `del ms ${desde} al ${hasta}`).join(' y ')}`,
      explicacion: `Atiende de una en una, en el orden en que llegan, y con cada una tarda ${configuracion.servicio} ms.`,
      partes: [],
      relaciones: [{ tipo: 'alimenta', hacia: 'peticiones', explicacion: 'Las contesta.' }],
    };
  if (id === 'peticiones')
    return {
      id,
      padre: null,
      nombre: 'Las peticiones',
      valor: cuantas(peticiones.length),
      explicacion: `Toca una cada ${configuracion.cada} ms. ${COMO_PIDE[configuracion.cliente]}`,
      partes: peticiones.map((_, i): IdPieza => `peticiones/peticion-${i + 1}`),
      relaciones: [],
      ...(configuracion.cliente === 'a-su-hora' ? { termino: 'carga-de-ritmo-fijo' } : {}),
    };
  if (id === 'sin-salir')
    return {
      id,
      padre: null,
      nombre: 'Las que tocaban y no han salido',
      valor: cuantas(sinSalir(estado)),
      explicacion: SIN_SALIR[configuracion.cliente],
      partes: [],
      relaciones: [],
      ...(configuracion.cliente === 'espera' ? { termino: 'omision-coordinada' } : {}),
    };
  if (id === 'medidas') {
    const medidas = peticiones.map(tarda);
    const cifras = PERCENTILES.flatMap(({ nombre, p }) => {
      const valor = percentil(medidas, p);
      return valor === null ? [] : [{ nombre, valor: `${valor} ms`, categoria: 'ilustracion' as const }];
    });
    return {
      id,
      padre: null,
      nombre: 'Lo que apunta el cliente',
      valor: cifras.map(({ nombre, valor }) => `${nombre}, ${valor}`).join('; ') || 'todavía nada',
      cifras,
      explicacion:
        'El p90 es el tiempo que no pasan nueve de cada diez medidas. El p50 es la mediana, y no lo pasa la mitad.',
      partes: [],
      relaciones: [{ tipo: 'necesita', hacia: 'peticiones', explicacion: 'Hay una medida por petición.' }],
      termino: 'percentil',
    };
  }
  return laPeticion(estado, id);
}
