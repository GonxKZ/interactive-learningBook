/**
 * Una resta escrita como en un cuaderno, las banderas que deja y los saltos que las miran. A la derecha está el programa,
 * que es de verdad, y `rip`, que dice por dónde va.
 */
import type { Montaje } from '#dominio/montaje/montaje.ts';
import type { Estado } from './casos.ts';
import { elResultado, laAlu, losDosNumeros } from './cuaderno.ts';
import { escenaDe } from './escena.ts';
import { elContador, elDeRiscv, elPrograma, loQueContesta } from './hoja.ts';
import { lasBanderas, losSaltos } from './tabla.ts';

export { estadoDelPaso, PASOS, REPOSO } from './casos.ts';

export function montaje(estado: Estado): Montaje {
  const escena = escenaDe(estado);
  // En RISC-V compara el propio salto: no hay ni resta, ni banderas, ni nadie que las mire.
  const soloEnLasOtras =
    escena.programa.isa === 'riscv64' ? [] : [laAlu, elResultado, lasBanderas, losSaltos];
  const partes = [losDosNumeros, ...soloEnLasOtras, elPrograma, elContador, loQueContesta, elDeRiscv];
  return {
    metros: 0.01,
    pose: { mira: [4.1, 0, 0.2], distancia: 60, grados: -2, altura: 66 },
    solidos: partes.flatMap((parte) => parte(escena)),
  };
}
