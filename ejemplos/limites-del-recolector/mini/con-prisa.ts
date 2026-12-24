import { MaquinaQueRecoge } from './recolector.ts';
import type { Valor } from './maquina.ts';

export class ConPrisa extends MaquinaQueRecoge {
  // region: prisa
  /** Recoge antes de meter el nuevo, para hacerle sitio. */
  override mete(valor: Valor): void {
    if (this.estres || this.objetos.size >= this.limite) this.recoge();
    super.mete(valor);
  }
  // endregion
}
