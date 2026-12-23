/** Donde se van dejando las instrucciones de una función de WebAssembly mientras se escribe. */
import {
  cambiaLocal,
  leeLocal,
  pasaPorLocal,
  sencilla,
  type FuncionBinaria,
  type InstruccionWasm,
  type Sencilla,
  type TipoWasm,
} from './ensamblador.ts';

export interface InstruccionEmitida extends InstruccionWasm {
  /** El nodo del programa del que sale. */
  readonly nodo: number;
  /** Cuántos bloques hay abiertos alrededor, para sangrarla. */
  readonly sangria: number;
}
export interface FuncionWasm extends FuncionBinaria {
  readonly nombre: string;
  /** `null` si es una ayuda que llevan todos los programas. */
  readonly nodo: number | null;
  readonly nombresDeLocales: readonly string[];
  readonly instrucciones: readonly InstruccionEmitida[];
}
/** Un sitio donde ir dejando instrucciones, con sus variables y la sangría que toca. */
export class Escritor {
  readonly instrucciones: InstruccionEmitida[] = [];
  readonly locales: TipoWasm[] = [];
  readonly nombres: string[];
  nodo = 0;
  private sangria = 1;
  private readonly usados = new Map<string, number>();
  private readonly libres = new Map<TipoWasm, number[]>();

  constructor(parametros: readonly string[]) {
    this.nombres = [...parametros];
  }

  pon(...instrucciones: readonly (InstruccionWasm | Sencilla)[]): void {
    for (const una of instrucciones) {
      const { texto, bytes } = typeof una === 'string' ? sencilla(una) : una;
      const cierra = texto === 'end' || texto === 'else';
      if (cierra) this.sangria -= 1;
      this.instrucciones.push({ texto, bytes, nodo: this.nodo, sangria: this.sangria });
      if (texto === 'else' || /^(?:block|loop|if)\b/u.test(texto)) this.sangria += 1;
    }
  }
  nueva(tipo: TipoWasm, nombre: string): number {
    const veces = (this.usados.get(nombre) ?? 0) + 1;
    this.usados.set(nombre, veces);
    this.locales.push(tipo);
    return this.nombres.push(veces === 1 ? nombre : `${nombre}.${veces}`) - 1;
  }
  /** Una variable para un momento. Se devuelve con `suelta` y la puede usar otro. */
  toma(tipo: TipoWasm): number {
    return this.libres.get(tipo)?.pop() ?? this.nueva(tipo, `t_${tipo}`);
  }
  suelta(tipo: TipoWasm, lugar: number): void {
    this.libres.set(tipo, [...(this.libres.get(tipo) ?? []), lugar]);
  }
  lee(lugar: number): InstruccionWasm {
    return leeLocal(lugar, this.nombres[lugar] ?? '');
  }
  cambia(lugar: number): InstruccionWasm {
    return cambiaLocal(lugar, this.nombres[lugar] ?? '');
  }
  pasaPor(lugar: number): InstruccionWasm {
    return pasaPorLocal(lugar, this.nombres[lugar] ?? '');
  }
}
