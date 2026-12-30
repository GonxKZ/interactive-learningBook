/**
 * Quita las `phi`, que ninguna máquina sabe ejecutar: su trabajo lo hacen copias al final de cada bloque
 * anterior.
 */
import { buscar } from '../tablas.ts';
import {
  sucesoresDe,
  type Bloque,
  type Final,
  type FuncionIr,
  type Instruccion,
  type Operando,
  type RegistroVirtual,
} from './ir.ts';
import { loQueViene } from './analisis-de-flujo.ts';
import { siguienteId } from './ssa.ts';

interface Copia {
  readonly destino: number;
  readonly origen: Operando;
}

/**
 * Pone en fila unas copias que se hacen a la vez. Ninguna puede pisar un registro que otra tiene que leer
 * todavía. Si dan la vuelta entre ellas, como en un intercambio, una se guarda antes en otro sitio.
 */
export function enFila(copias: readonly Copia[], guardar: (registro: number) => number): readonly Copia[] {
  const esInutil = ({ destino, origen }: Copia): boolean =>
    origen.clase === 'registro' && origen.registro === destino;
  let quedan = copias.filter((copia) => !esInutil(copia) && copia.origen.clase !== 'indefinido');
  const fila: Copia[] = [];
  while (quedan.length > 0) {
    const leidos = new Set(quedan.map(({ origen }) => (origen.clase === 'registro' ? origen.registro : -1)));
    const libre = quedan.find(({ destino }) => !leidos.has(destino));
    if (libre !== undefined) {
      fila.push(libre);
      quedan = quedan.filter((copia) => copia !== libre);
      continue;
    }
    const [primera] = quedan;
    if (primera === undefined) break;
    const guardado = guardar(primera.destino);
    fila.push({ destino: guardado, origen: { clase: 'registro', registro: primera.destino } });
    quedan = quedan.map((copia) =>
      copia.origen.clase === 'registro' && copia.origen.registro === primera.destino
        ? { ...copia, origen: { clase: 'registro', registro: guardado } }
        : copia,
    );
  }
  return fila;
}

/** Cambia un destino de la última línea de un bloque. */
function llevarA(final: Final, de: number, a: number): Final {
  if (final.clase === 'salta') return final.a === de ? { ...final, a } : final;
  if (final.clase === 'devuelve') return final;
  return {
    ...final,
    cierto: final.cierto === de ? a : final.cierto,
    falso: final.falso === de ? a : final.falso,
  };
}

export function quitarPhis(funcion: FuncionIr): FuncionIr {
  const registros: RegistroVirtual[] = [...funcion.registros];
  let id = siguienteId(funcion);
  let bloque = 1 + Math.max(...funcion.bloques.map((uno) => uno.id));
  const conPhi = new Map(
    funcion.bloques.map((uno) => [uno.id, uno.instrucciones.filter(({ operacion }) => operacion === 'phi')]),
  );
  const guardar = (registro: number): number => {
    const { tipo } = registros[registro] ?? { tipo: 'ptr' };
    return registros.push({ nombre: '', tipo, version: 0 }) - 1;
  };
  const enElCamino = (desde: number, hasta: number): readonly Instruccion[] => {
    const phis = buscar(conPhi, hasta);
    const copias = phis.flatMap((phi) =>
      loQueViene(phi, desde).flatMap((origen) =>
        phi.destino === null ? [] : [{ destino: phi.destino, origen }],
      ),
    );
    return enFila(copias, guardar).map(({ destino, origen }) => {
      const [modelo] = phis;
      id += 1;
      return {
        id: id - 1,
        operacion: 'copia',
        destino,
        operandos: [origen],
        datos: [],
        vienen: [],
        nodo: modelo?.nodo ?? funcion.nodo,
        sitio: modelo?.sitio ?? { linea: 1, columna: 1 },
        segura: true,
      };
    });
  };
  const bloques = funcion.bloques.flatMap((uno): readonly Bloque[] => {
    const instrucciones = uno.instrucciones.filter(({ operacion }) => operacion !== 'phi');
    const siguen = sucesoresDe(uno.final);
    const [unico] = siguen;
    if (siguen.length === 1 && unico !== undefined) {
      return [{ ...uno, instrucciones: [...instrucciones, ...enElCamino(uno.id, unico)] }];
    }
    // Si el bloque puede seguir por dos sitios, las copias de uno no pueden hacerse también yendo al otro.
    const intermedios: Bloque[] = [];
    let { final } = uno;
    for (const hasta of siguen) {
      const copias = enElCamino(uno.id, hasta);
      if (copias.length === 0) continue;
      const nombre = `${uno.nombre}.camino.${intermedios.length + 1}`;
      intermedios.push({
        id: bloque,
        nombre,
        instrucciones: copias,
        final: { clase: 'salta', a: hasta, nodo: uno.final.nodo },
      });
      final = llevarA(final, hasta, bloque);
      bloque += 1;
    }
    return [{ ...uno, instrucciones, final }, ...intermedios];
  });
  return { ...funcion, registros, bloques };
}
