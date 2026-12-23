import type { Nodo } from './arbol.ts';
import type { Sitio } from './fichas.ts';

export type Aviso = { sitio: Sitio; mensaje: string };
export type Funcion = {
  nombre: string;
  capturas: Simbolo[];
  ocupadas: number;
  ranuras: number; // las que ha llegado a ocupar a la vez
};
// region: simbolo
export type Simbolo = {
  nombre: string;
  clase: string; // «sea», «var», «parametro», «para», «fn»…
  sitio: Sitio | null; // dónde se declara; null si ya venía con L
  funcion: Funcion | null; // a qué función pertenece; null si es global
  ranura: number;
  capturada: boolean;
};
// endregion

const DE_L = 'RADIO LADO escribe raiz suelo num ent texto abs min max';

export class Resolutor {
  readonly usos = new Map<Nodo, Simbolo>();
  readonly declarados = new Map<Nodo, Simbolo>();
  readonly funciones: Funcion[] = [];
  readonly avisos: Aviso[] = [];
  readonly ambitos: Map<string, Simbolo>[] = [new Map()];
  readonly abiertas: Funcion[] = [];
  private globales = 0;
  /** Por si alguien quiere verlo trabajar. */
  alDar: (que: string, nodo: Nodo, simbolo?: Simbolo) => void = () => {};

  constructor() {
    for (const nombre of DE_L.split(' '))
      this.crea({ nombre, clase: 'de L', sitio: null });
  }

  // region: busca
  /** El símbolo al que se refiere un nombre. Mira de dentro afuera. */
  busca(nombre: string): Simbolo | undefined {
    for (const ambito of this.ambitos.toReversed()) {
      const simbolo = ambito.get(nombre);
      if (simbolo !== undefined) return simbolo;
    }
    return undefined;
  }
  // endregion

  // region: declara
  declara(nodo: Nodo): void {
    const { clase, texto: nombre, sitio } = nodo;
    const otro = this.ambitos.at(-1)?.get(nombre);
    if (otro?.sitio)
      this.avisa(
        nodo,
        `«${nombre}» ya está declarado, en la línea ${otro.sitio.linea}`,
      );
    const simbolo = this.crea({ nombre, clase, sitio });
    this.declarados.set(nodo, simbolo);
    this.alDar('declara', nodo, simbolo);
  }
  // endregion

  // region: crea
  private crea(datos: Pick<Simbolo, 'nombre' | 'clase' | 'sitio'>) {
    const funcion = this.abiertas.at(-1) ?? null;
    const ranura = this.reserva(1);
    const simbolo = { ...datos, funcion, ranura, capturada: false };
    this.ambitos.at(-1)?.set(datos.nombre, simbolo);
    return simbolo;
  }
  private reserva(cuantas: number): number {
    const funcion = this.abiertas.at(-1);
    if (funcion === undefined) return this.globales++;
    funcion.ocupadas += cuantas;
    funcion.ranuras = Math.max(funcion.ranuras, funcion.ocupadas);
    return funcion.ocupadas - cuantas;
  }
  // endregion

  // region: en-ambito
  private enAmbito(nodo: Nodo, recorre: () => void): void {
    const funcion = this.abiertas.at(-1);
    const ocupadas = funcion?.ocupadas ?? 0;
    this.ambitos.push(new Map());
    this.alDar('abre', nodo);
    recorre();
    this.alDar('cierra', nodo);
    this.ambitos.pop();
    if (funcion !== undefined) funcion.ocupadas = ocupadas;
  }
  // endregion

  // region: usa
  private usa(nodo: Nodo): Simbolo | undefined {
    const simbolo = this.busca(nodo.texto);
    this.alDar('busca', nodo, simbolo);
    if (simbolo === undefined) {
      this.avisa(nodo, `«${nodo.texto}» no está declarado aquí`);
      return undefined;
    }
    this.usos.set(nodo, simbolo);
    this.captura(simbolo, this.abiertas.length - 1);
    return simbolo;
  }
  // endregion

  // region: captura
  /** Si la variable es de otra función, la función en curso se la lleva. */
  private captura(simbolo: Simbolo, nivel: number): void {
    const funcion = this.abiertas[nivel];
    if (simbolo.funcion === null || funcion === undefined) return;
    if (simbolo.funcion === funcion) return;
    this.captura(simbolo, nivel - 1); // y las de en medio, también
    simbolo.capturada = true;
    if (!funcion.capturas.includes(simbolo))
      funcion.capturas.push(simbolo);
  }
  // endregion

  private avisa({ sitio }: Nodo, mensaje: string): void {
    this.avisos.push({ sitio, mensaje });
  }

  // region: recorre
  recorre(nodo: Nodo): void {
    switch (nodo.clase) {
      case 'sea':
      case 'var':
        this.hijos(nodo); // primero el valor
        this.declara(nodo); // y después el nombre
        return;
      case 'nombre':
        this.usa(nodo);
        return;
      case 'bloque':
        this.enAmbito(nodo, () => this.hijos(nodo));
        return;
      case 'asigna':
        this.hijos(nodo);
        this.asigna(nodo);
        return;
      case 'para':
        this.para(nodo);
        return;
      case 'funcion':
        this.funcion(nodo);
        return;
      default:
        this.hijos(nodo);
    }
  }
  // endregion
  private hijos({ hijos }: Nodo): void {
    for (const hijo of hijos) this.recorre(hijo);
  }

  // region: asigna
  private asigna(nodo: Nodo): void {
    const simbolo = this.usa(nodo);
    if (simbolo !== undefined && simbolo.clase !== 'var')
      this.avisa(nodo, `«${nodo.texto}» no se puede cambiar`);
  }
  // endregion

  private para(nodo: Nodo): void {
    const cuerpo = nodo.hijos.at(-1);
    for (const limite of nodo.hijos.slice(0, -1)) this.recorre(limite);
    this.enAmbito(nodo, () => {
      this.reserva(2); // por dónde va y dónde acaba
      this.declara(nodo);
      if (cuerpo !== undefined) this.hijos(cuerpo);
    });
  }

  // region: funcion
  private funcion(nodo: Nodo, nombre = 'fn'): void {
    const funcion = { nombre, capturas: [], ocupadas: 0, ranuras: 0 };
    this.funciones.push(funcion);
    this.abiertas.push(funcion);
    this.enAmbito(nodo, () => {
      for (const hijo of nodo.hijos)
        if (hijo.clase === 'parametro') this.declara(hijo);
        else if (hijo.clase === 'bloque') this.hijos(hijo);
    });
    this.abiertas.pop();
  }
  // endregion

  // region: programa
  programa(declaraciones: Nodo[]): void {
    this.ambitos.push(new Map());
    for (const nodo of declaraciones) {
      if (nodo.clase === 'estructura') continue;
      if (nodo.clase === 'sea') this.hijos(nodo);
      else this.funcion(nodo, nodo.texto);
      this.declara(nodo);
    }
  }
  // endregion
}
