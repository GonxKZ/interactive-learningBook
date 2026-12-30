/**
 * El programa `cuenta` a mitad de dos sumas: su memoria, los dos procesadores en los que están A y B y lo que apunta de él
 * el núcleo.
 *
 * Cada hilo tiene su columna, y lo que ocupa la lámina de lado a lado es de los tres. Una suma va y viene entre un
 * procesador y la memoria. Cuando un hilo deja el procesador, sus registros bajan a su ficha.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { esconder } from '../lam-anatomia-de-un-proceso/solidos.ts';
import { estadoDelPaso, REPOSO } from './casos.ts';
import type { Estado } from './casos.ts';
import { losHilosDeCobre } from './hilos-de-cobre.ts';
import lamina from './lamina.ts';
import { laMemoria } from './memoria.ts';
import { elNucleo } from './nucleo.ts';
import { losProcesadores } from './procesadores.ts';

export { estadoDelPaso, REPOSO };

/** La pieza de la que se habla lleva la luz entera, y las que ya se han visto, un rastro. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos.slice(0, paso + 1) ?? [];
  return new Map(pasos.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.8 : 0.12]));
}
/** Los huecos vacíos no se encienden aunque se hable de su pieza. */
const APAGADOS = /^(?:hueco-|sitio-de-)/;
/**
 * Los hilos largos se encienden con el registro del que salen, pero no son de su pieza. Si lo fueran, para ir a ver el
 * registro habría que alejarse hasta que cupiera el hilo entero.
 */
const DE_LEJOS: Readonly<Record<string, string>> = {
  'hilo-rsp-a': 'procesador-1/pila',
  'hilo-fs-a': 'procesador-1/propio',
  'marca-a': 'procesador-1/siguiente',
};
const suLuz = (id: string): string | undefined =>
  Object.entries(DE_LEJOS).find(([empieza]) => id.startsWith(empieza))?.[1];

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (uno: Solido): Solido => {
    if (APAGADOS.test(uno.id)) return uno;
    const suyas = [uno.pieza, suLuz(uno.id)].map((pieza) =>
      pieza === undefined ? 0 : (luz.get(pieza) ?? 0),
    );
    const mayor = Math.max(...suyas);
    return mayor === 0 ? uno : { ...uno, luz: Math.max(mayor, uno.luz ?? 0) };
  };
  return {
    metros: 0.01,
    pose: { mira: [0, 1, 1.6], distancia: 154, grados: -8, altura: 52 },
    solidos: esconder([
      ...laMemoria(estado),
      ...losProcesadores(estado),
      ...elNucleo(estado),
      ...losHilosDeCobre(estado),
    ]).map(conLuz),
  };
}
