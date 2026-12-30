// node traza.ts programa.l recogida 3   Cuenta esa recogida objeto por objeto.
// node traza.ts programa.l devuelve     La pila antes, durante y después de un DEVUELVE.
import { readFileSync } from 'node:fs';
import { compila } from './compilador.ts';
import { leer } from './leer.ts';
import type { Valor } from './maquina.ts';
import { MaquinaQueRecoge } from './recolector.ts';

type Objeto = Parameters<MaquinaQueRecoge['vecinos']>[0];
const [archivo = '', que = '', cual = '1'] = process.argv.slice(2);

/** De un punto, su x, porque la y es siempre 0. De un tramo, sus dos puntos. */
function nombre(cosa: unknown): string {
  if (cosa === null) return 'nada';
  if (typeof cosa !== 'object') return String(cosa);
  if (Array.isArray(cosa))
    return typeof cosa[0] === 'number' ? `(${cosa[0]})` : cosa.map(nombre).join('→');
  if ('bytes' in cosa) return 'código';
  const trozo = 'trozo' in cosa ? cosa.trozo : null;
  return typeof trozo === 'object' && trozo !== null && 'nombre' in trozo
    ? String(trozo.nombre)
    : '¿?';
}
const lista = (cosas: unknown[]): string => cosas.map(nombre).join(' ') || '-';
const di = (uno: string, otro: string): void =>
  console.log(`${uno.padEnd(9)}  ${otro}`);

class QueCuenta extends MaquinaQueRecoge {
  van = 0;
  empezada = false;
  /** Cómo se llamaba cada uno, porque al vaciarlos se pierde. */
  nombres = new Map<Objeto, string>();
  sobran: string[] = [];

  override recoge(): void {
    this.van += 1;
    if (this.van !== Number(cual)) return super.recoge();
    for (const objeto of this.objetos) this.nombres.set(objeto, nombre(objeto));
    di('MIRA', 'QUEDAN POR MIRAR');
    super.recoge();
    di('SOBRAN', this.sobran.join(' '));
    this.nombres.clear();
  }

  override vecinos(objeto: Objeto): unknown[] {
    const suyos = super.vecinos(objeto);
    if (this.nombres.size === 0) return suyos;
    const { grises, marcados } = this;
    if (!this.empezada) di('', lista([...grises, objeto]));
    this.empezada = true;
    const nuevos = suyos.filter(
      (uno) => typeof uno === 'object' && uno !== null && !marcados.has(uno),
    );
    di(nombre(objeto), lista([...grises, ...nuevos]));
    return suyos;
  }

  override libera(objeto: Objeto): void {
    const suyo = this.nombres.get(objeto);
    if (suyo !== undefined) this.sobran.push(suyo);
    super.libera(objeto);
  }
}

class QueDevuelve extends MaquinaQueRecoge {
  devolviendo = false;
  override mete(valor: Valor): void {
    if (this.devolviendo) di('en medio', lista(this.pila));
    super.mete(valor);
    if (this.devolviendo) di('después', lista(this.pila));
    this.devolviendo = false;
  }
}

const modulo = compila(leer(readFileSync(archivo, 'utf8')));
const maquina = que === 'recogida' ? new QueCuenta(modulo) : new QueDevuelve(modulo);
maquina.escribe = () => {};
if (maquina instanceof QueDevuelve) {
  let veces = 0;
  maquina.mira = (instruccion) => {
    if (instruccion !== 'DEVUELVE' || maquina.marcos.length !== 2) return;
    veces += 1;
    if (veces !== Number(cual)) return;
    di('antes', lista(maquina.pila));
    maquina.devolviendo = true;
  };
}
maquina.carga();
maquina.llama('principal');
