/** El motor de las secuencias y sus invariantes. */
import { trozosEnUso } from '../comun/asignador.ts';
import type { MotorDeTaller } from '../comun/taller.ts';
import { crearMotor, enReposo } from '../comun/taller.ts';
import { anatomia } from './anatomia.ts';
import { estructura } from './estructura.ts';
import type { Paso, Resultado } from './hechos.ts';
import {
  DEL_NODO,
  DE_LA_LISTA,
  OBJETO,
  cuantosHay,
  direccionesDe,
  elementosDe,
  mirar,
  nodosDe,
  vectorPorDentro,
} from './modelo.ts';
import type { EstadoDeSecuencia, Operacion } from './modelo.ts';
import { relato } from './relato.ts';
import type { Configuracion, Estado } from './tipos.ts';

/** Una fila corriente después de una operación, y dónde queda el número que estaba apuntado. */
interface Fila {
  readonly numeros: readonly number[];
  readonly apuntada: number;
}

function despuesDe({ numeros, apuntada }: Fila, operacion: Operacion): Fila {
  const meterEn = (posicion: number, valor: number): Fila => ({
    numeros: numeros.toSpliced(posicion, 0, valor),
    apuntada: apuntada >= posicion ? apuntada + 1 : apuntada,
  });
  switch (operacion.tipo) {
    case 'anadir': {
      const nuevos = Array.from({ length: operacion.cuantos }, (_, orden) => operacion.valor + orden);
      return { numeros: [...numeros, ...nuevos], apuntada };
    }
    case 'meter':
      return meterEn(operacion.posicion, operacion.valor);
    case 'meter-aqui':
      return meterEn(apuntada, operacion.valor);
    case 'quitar':
      return {
        numeros: numeros.toSpliced(operacion.posicion, 1),
        apuntada:
          apuntada === operacion.posicion ? -1 : apuntada > operacion.posicion ? apuntada - 1 : apuntada,
      };
    case 'apuntar':
      return { numeros, apuntada: operacion.posicion };
    case 'recorrer':
    case 'seguir':
      return { numeros, apuntada };
  }
}

const filaDe = ({ datos, terminadas }: Estado): Fila =>
  terminadas.reduce<Fila>((fila, { operacion }) => despuesDe(fila, operacion), {
    numeros: datos.forma.inicial,
    apuntada: -1,
  });

const guardaLoQueDebe = (estado: Estado): boolean =>
  elementosDe(estado.datos).join() === filaDe(estado).numeros.join();

/** Un puntero que vale señala al número que se apuntó, esté donde esté ahora. */
function elPunteroDiceLaVerdad(estado: Estado): boolean {
  const { puntero } = estado.datos.cabecera;
  if (puntero?.suerte !== 'vale') return true;
  return direccionesDe(estado.datos)[filaDe(estado).apuntada] === puntero.direccion;
}

/** Los tres punteros del vector van en orden, o los dos sentidos de la lista y su cuenta dicen lo mismo. */
function estaBienHecha({ datos }: Estado): boolean {
  if (datos.forma.estrategia === 'vector') {
    const { n, capacidad } = vectorPorDentro(datos);
    return n >= 0 && n <= capacidad;
  }
  const nodos = nodosDe(datos);
  const alReves: number[] = [];
  for (
    let nodo = mirar(datos.memoria, DE_LA_LISTA.ultimo);
    nodo !== OBJETO && alReves.length <= nodos.length;
    nodo = mirar(datos.memoria, nodo + DEL_NODO.anterior)
  )
    alReves.push(nodo);
  return nodos.length === cuantosHay(datos) && nodos.join() === alReves.toReversed().join();
}

/** Lo que `malloc` tiene dado es lo que usa la estructura: un bloque como mucho, o un nodo por número. */
function nadaSePierde({ datos }: Estado): boolean {
  const dados = Object.keys(trozosEnUso(datos.cabecera.monton)).length;
  if (datos.forma.estrategia === 'lista') return dados === cuantosHay(datos);
  return dados === (vectorPorDentro(datos).capacidad === 0 ? 0 : 1);
}

export const motor: MotorDeTaller<Configuracion, EstadoDeSecuencia, Operacion, Paso, Resultado> = crearMotor({
  id: 'lab08/secuencias',
  estructura,
  relato,
  anatomia,
  invariantes: [
    {
      nombre: 'guarda los mismos números que una fila corriente, en el mismo orden',
      seCumple: enReposo(guardaLoQueDebe),
    },
    {
      nombre: 'un puntero que vale señala al número que se apuntó',
      seCumple: enReposo(elPunteroDiceLaVerdad),
    },
    {
      nombre: 'el vector no se sale de su bloque y la lista dice lo mismo en los dos sentidos',
      seCumple: enReposo(estaBienHecha),
    },
    { nombre: 'no se pierde ni se guarda de más ningún trozo de memoria', seCumple: enReposo(nadaSePierde) },
  ],
});
