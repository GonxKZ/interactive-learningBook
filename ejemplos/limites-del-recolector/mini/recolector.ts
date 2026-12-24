import type { Trozo } from './codigo.ts';
import { Maquina } from './maquina.ts';
import type { Celda, Clausura, Valor } from './maquina.ts';

// region: objetos
/** Una estructura, una función con sus capturas, la celda de una
 *  variable capturada o el código de una función. */
type Objeto = Valor[] | Clausura | Celda | Trozo;
const esObjeto = (cosa: unknown): cosa is Objeto =>
  Array.isArray(cosa) ||
  (typeof cosa === 'object' && cosa !== null && !('nativa' in cosa));
// endregion

export class MaquinaQueRecoge extends Maquina {
  objetos = new Set<Objeto>();
  textos = new Set<string>();
  /** Con cuántos objetos toca recoger. */
  limite = 8;
  estres = false;
  cuenta: (linea: string) => void = () => {};

  // region: marcar
  marcados = new Set<unknown>();
  grises: Objeto[] = [];

  /** Lo marca y, si puede apuntar a otros, lo deja pendiente. */
  alcanza(cosa: unknown): void {
    if (this.marcados.has(cosa)) return;
    this.marcados.add(cosa);
    if (esObjeto(cosa)) this.grises.push(cosa);
  }

  raices(): unknown[] {
    const { pila, globales, abiertas, marcos } = this;
    const enMarcha = marcos.map(({ funcion }) => funcion);
    return [...pila, ...globales, ...enMarcha, ...abiertas];
  }

  vecinos(objeto: Objeto): unknown[] {
    if (Array.isArray(objeto)) return objeto;
    if ('trozo' in objeto) return [objeto.trozo, ...objeto.capturas];
    if ('bytes' in objeto) return objeto.constantes;
    return [objeto.valor];
  }
  // endregion

  // region: recoge
  recoge(): void {
    const { marcados, objetos, textos } = this;
    const habia = objetos.size;
    marcados.clear();
    for (const raiz of this.raices()) this.alcanza(raiz);
    for (;;) {
      const gris = this.grises.pop();
      if (gris === undefined) break;
      for (const otro of this.vecinos(gris)) this.alcanza(otro);
    }
    this.olvidaTextos();
    for (const objeto of objetos)
      if (!marcados.has(objeto)) this.libera(objeto);
    this.limite = Math.max(8, 2 * objetos.size);
    this.cuenta(
      `había ${habia}, quedan ${objetos.size}; textos, ${textos.size}`,
    );
  }
  // endregion

  // region: textos
  /** La tabla no es raíz. Lo que solo está en ella, sobra. */
  olvidaTextos(): void {
    for (const texto of this.textos)
      if (!this.marcados.has(texto)) this.textos.delete(texto);
  }
  // endregion

  // region: libera
  /** Deja el objeto inservible, para que se note si alguien lo usa. */
  libera(objeto: Objeto): void {
    this.objetos.delete(objeto);
    if (Array.isArray(objeto)) objeto.length = 0;
    else if ('trozo' in objeto) objeto.capturas.length = 0;
    else if ('lugar' in objeto) objeto.lugar = -1;
  }
  // endregion

  // region: nace
  /** Todo lo que se crea pasa por aquí al meterlo en la pila. */
  override mete(valor: Valor): void {
    super.mete(valor);
    if (typeof valor === 'string') this.textos.add(valor);
    if (!esObjeto(valor) || this.objetos.has(valor)) return;
    this.objetos.add(valor);
    if (this.estres || this.objetos.size > this.limite) this.recoge();
  }

  override abre(lugar: number): Celda {
    const celda = super.abre(lugar);
    this.objetos.add(celda);
    return celda;
  }
  // endregion
}
