/** Lo que se puede hacer con los punteros de una escena, y lo que viaja cuando se hace. */
import { aplicar } from '#dominio/instrumentos/ins-aritmetica-de-punteros/maquina.ts';
import type {
  Accion,
  Configuracion,
  Estado,
  Suceso,
} from '#dominio/instrumentos/ins-aritmetica-de-punteros/maquina.ts';
import {
  PROGRAMA,
  idDeElemento,
  idDePuntero,
} from '#dominio/instrumentos/ins-aritmetica-de-punteros/textos.ts';
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** Todos menos los que el programa solo usa para comparar, como `fin`. */
export function losQueSeMueven({ punteros, guion }: Configuracion): readonly string[] {
  const nombres = punteros.map(({ nombre }) => nombre);
  if (guion.length === 0 || guion.some(({ tipo }) => tipo === 'mover-todos')) return nombres;
  const usados = new Set(guion.flatMap((accion) => ('puntero' in accion ? [accion.puntero] : [])));
  return nombres.filter((nombre) => usados.has(nombre));
}

/** Las cuentas con dos punteros. Con cuatro, avanzar y retroceder todos a la vez. La que se acaba de hacer, no. */
export function cuentasPosibles(estado: Estado): readonly Accion[] {
  if (estado.parada !== null) return [];
  const [uno, otro, ...mas] = estado.punteros.map(({ nombre }) => nombre);
  if (uno === undefined || otro === undefined) return [];
  const cuentas: readonly Accion[] =
    mas.length > 0
      ? [
          { tipo: 'mover-todos', cuanto: 1 },
          { tipo: 'mover-todos', cuanto: -1 },
        ]
      : [
          { tipo: 'comparar', izquierdo: uno, operador: '==', derecho: otro },
          { tipo: 'comparar', izquierdo: uno, operador: '<', derecho: otro },
          { tipo: 'restar', izquierdo: otro, derecho: uno },
        ];
  return cuentas.filter((cuenta) => !mismoDato(aplicar(estado, cuenta).estado, estado));
}

export function viajesDe({
  sucesos,
  estado: { punteros },
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  const suByte = (nombre: string): readonly Viaje[] =>
    punteros.flatMap((puntero) =>
      puntero.nombre === nombre
        ? [{ desde: idDePuntero(nombre), hacia: PROGRAMA, que: `byte ${String(puntero.direccion)}` }]
        : [],
    );
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'lee')
      return [{ desde: idDeElemento(suceso.array, suceso.indice), hacia: PROGRAMA, que: suceso.valor }];
    if (suceso.tipo === 'compara' || suceso.tipo === 'resta')
      return [...suByte(suceso.izquierdo), ...suByte(suceso.derecho)];
    return [];
  });
}
