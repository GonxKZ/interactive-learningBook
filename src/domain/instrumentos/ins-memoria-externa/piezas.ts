/** Lo que el lector puede señalar: las dos memorias, sus bloques, cada dato y la cuenta. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { bloqueDe, datosDe } from './motor.ts';
import type { Bloque, Estado } from './motor.ts';

export const piezas = (): readonly IdPieza[] => ['cerca', 'lejos', 'cuenta'];

const cuantosBloques = ({ configuracion, orden }: Estado): number =>
  Math.ceil(orden.length / configuracion.porBloque);

const rango = ({ desde, hasta }: Bloque): string =>
  desde === hasta ? `dato ${String(desde)}` : `datos ${String(desde)} a ${String(hasta)}`;

/** Todo lo que se cuenta aquí es del modelo, no de un ordenador. */
const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

const cuantosCaben = (n: number): string => (n === 1 ? '1 bloque' : `${String(n)} bloques`);

function cerca({ cerca: copias, configuracion }: Estado): PiezaViva {
  const { caben, porBloque } = configuracion;
  return {
    id: 'cerca',
    padre: null,
    nombre: 'La memoria de cerca',
    valor: `${String(copias.length)} de ${cuantosCaben(caben)}`,
    explicacion:
      copias.length < caben
        ? 'Todavía queda sitio. Trabajar con lo que hay aquí no se cuenta.'
        : 'Está llena. Para traer otro bloque se olvida el que lleva más tiempo sin usarse.',
    cifras: [cifra('`M`, los datos que caben', String(caben * porBloque))],
    partes: copias.map(({ bloque }) => `cerca/${String(bloque)}`),
    relaciones: [],
  };
}

function lejos(estado: Estado): PiezaViva {
  const { configuracion, orden } = estado;
  const bloques = cuantosBloques(estado);
  return {
    id: 'lejos',
    padre: null,
    nombre: 'La memoria lejana',
    valor: cuantosCaben(bloques),
    explicacion:
      'Aquí está la tabla entera, fila detrás de fila. Solo se puede traer de ella un bloque cada vez.',
    cifras: [
      cifra('`N`, los datos de la tabla', String(orden.length)),
      cifra('`B`, los datos de un bloque', String(configuracion.porBloque)),
    ],
    partes: Array.from({ length: bloques }, (_, i) => `lejos/${String(i)}`),
    relaciones: [],
  };
}

function cuenta({ viajes, gratis, hechas, orden }: Estado): PiezaViva {
  return {
    id: 'cuenta',
    padre: null,
    nombre: 'La cuenta',
    valor: viajes === 1 ? '1 viaje' : `${String(viajes)} viajes`,
    explicacion: 'En este modelo el coste es el número de viajes. Lo que sale gratis no suma nada.',
    cifras: [
      cifra('viajes', String(viajes)),
      cifra('lecturas gratis', String(gratis)),
      cifra('lecturas', `${String(hechas)} de ${String(orden.length)}`),
    ],
    partes: [],
    relaciones: [],
  };
}

function copia({ cerca: copias, configuracion }: Estado, numero: number): PiezaViva | null {
  const encontrada = copias.find(({ bloque }) => bloque === numero);
  if (encontrada === undefined) return null;
  return {
    id: `cerca/${String(numero)}`,
    padre: 'cerca',
    nombre: `Copia del bloque ${String(numero)}`,
    valor: rango(datosDe(numero, configuracion)),
    explicacion: `Se usó por última vez en la lectura número ${String(encontrada.usado)}.`,
    partes: [],
    relaciones: [
      {
        tipo: 'copia',
        hacia: `lejos/${String(numero)}`,
        explicacion: 'Mientras esté aquí, leer cualquiera de sus datos sale gratis.',
      },
    ],
  };
}

function bloque({ configuracion, cerca: copias }: Estado, numero: number): PiezaViva {
  const { desde, hasta } = datosDe(numero, configuracion);
  const estaCerca = copias.some((una) => una.bloque === numero);
  return {
    id: `lejos/${String(numero)}`,
    padre: 'lejos',
    nombre: `Bloque ${String(numero)}`,
    valor: rango({ numero, desde, hasta }),
    explicacion: estaCerca
      ? 'Ahora mismo tiene una copia cerca.'
      : 'No está cerca. Para leer uno de sus datos hay que traerlo entero.',
    partes: Array.from(
      { length: hasta - desde + 1 },
      (_, i) => `lejos/${String(numero)}/${String(desde + i)}`,
    ),
    relaciones: [],
  };
}

function dato({ configuracion, orden, hechas }: Estado, numero: number): PiezaViva {
  const { columnas } = configuracion;
  const lectura = orden.indexOf(numero) + 1;
  const donde = `Está en la fila ${String(Math.floor(numero / columnas))}, columna ${String(numero % columnas)}.`;
  const padre = `lejos/${String(bloqueDe(numero, configuracion))}`;
  return {
    id: `${padre}/${String(numero)}`,
    padre,
    nombre: `Dato ${String(numero)}`,
    valor: lectura <= hechas ? 'leído' : 'pendiente',
    explicacion:
      lectura <= hechas
        ? `${donde} Ha sido la lectura número ${String(lectura)}.`
        : `${donde} Se leerá en la lectura número ${String(lectura)}.`,
    partes: [],
    relaciones: [],
  };
}

/** Un número escrito sin adornos y menor que `tope`; `null` si no lo es. */
function numeroDe(texto: string | undefined, tope: number): number | null {
  if (texto === undefined || !/^(?:0|[1-9]\d*)$/u.test(texto)) return null;
  const numero = Number(texto);
  return numero < tope ? numero : null;
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [memoria, cual, resto, ...sobra] = id.split('/');
  if (cual === undefined) {
    if (memoria === 'cerca') return cerca(estado);
    if (memoria === 'lejos') return lejos(estado);
    return memoria === 'cuenta' ? cuenta(estado) : null;
  }
  const numero = numeroDe(cual, cuantosBloques(estado));
  if (numero === null || sobra.length > 0) return null;
  if (memoria === 'cerca') return resto === undefined ? copia(estado, numero) : null;
  if (memoria !== 'lejos') return null;
  if (resto === undefined) return bloque(estado, numero);
  const pedido = numeroDe(resto, estado.orden.length);
  if (pedido === null || bloqueDe(pedido, estado.configuracion) !== numero) return null;
  return dato(estado, pedido);
}
