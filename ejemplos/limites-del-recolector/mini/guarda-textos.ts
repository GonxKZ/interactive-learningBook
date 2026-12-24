import { MaquinaQueRecoge } from './recolector.ts';

export class GuardaTextos extends MaquinaQueRecoge {
  // region: raiz
  override raices(): unknown[] {
    return [...super.raices(), ...this.textos];
  }
  // endregion
}
