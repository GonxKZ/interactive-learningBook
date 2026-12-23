/** Lo que se puede cambiar en la escena libre, y lo que puede hacer el lector en cualquiera. */
import { MIB_POR_TROZO, cuantosVen } from '#dominio/instrumentos/ins-que-numero-mirar/cuentas.ts';
import { motor } from '#dominio/instrumentos/ins-que-numero-mirar/motor.ts';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-que-numero-mirar/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';
import { enMib } from './geometria.ts';

const SIN_MAXIMO = 'sin';
const MAXIMOS = [SIN_MAXIMO, '128', '256', '512'];
const DE_CADA_UNA = ['4', '12', '40'];

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'propia',
    rotulo: 'Lo que cada copia tiene para ella',
    ayuda: 'Además de la tabla de 100 MiB, que la comparten todas.',
    opciones: DE_CADA_UNA.map((valor) => ({ valor, rotulo: enMib(Number(valor)) })),
    leer: ({ propia }) => String(propia),
    poner: (configuracion, valor) => conSitio({ ...configuracion, propia: Number(valor) }),
  },
  {
    clase: 'elegir',
    id: 'maximo',
    rotulo: 'El máximo del grupo',
    opciones: MAXIMOS.map((valor) => ({
      valor,
      rotulo: valor === SIN_MAXIMO ? 'Sin máximo' : enMib(Number(valor)),
    })),
    leer: ({ maximo }) => (maximo === null ? SIN_MAXIMO : String(maximo)),
    poner: (configuracion, valor) =>
      conSitio({ ...configuracion, maximo: valor === SIN_MAXIMO ? null : Number(valor) }),
  },
];

/** La escena empieza con una copia abierta, si cabe. */
function conSitio(configuracion: Configuracion): Configuracion {
  const { maximo, trozos, propia } = configuracion;
  return { ...configuracion, copias: (maximo ?? Infinity) < trozos * MIB_POR_TROZO + propia ? 0 : 1 };
}

const LEIDO = 100;
const MAXIMO = 256;

/** Abrir, cerrar la última, escribir en lo que comparte, leer archivos y poner o quitar el máximo. */
export function acciones(estado: Estado): readonly Accion[] {
  const ultima = estado.procesos.at(-1);
  const compartido = ultima?.trozos.findIndex((trozo) => cuantosVen(estado, trozo) > 1) ?? -1;
  const todas: readonly Accion[] = [
    { tipo: 'abrir' },
    ...(ultima === undefined ? [] : [{ tipo: 'cerrar', proceso: ultima.n } as const]),
    ...(ultima === undefined || compartido === -1
      ? []
      : [{ tipo: 'escribir', proceso: ultima.n, trozo: compartido } as const]),
    { tipo: 'leer', mib: LEIDO },
    { tipo: 'maximo', mib: estado.maximo === null ? MAXIMO : null },
  ];
  // Abrir otra cuando no cabe, o leer más con el grupo lleno, no cambia nada.
  return todas.filter((accion) =>
    motor.reducir(estado, accion).sucesos.some(({ piezas }) => piezas.length > 0),
  );
}
