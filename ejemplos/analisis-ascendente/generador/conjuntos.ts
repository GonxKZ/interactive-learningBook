// FIRST y FOLLOW, como en el capítulo anterior, para reglas sin `[ ]` ni
// `{ }`.
import type { Gramatica } from './gramatica.ts';

export const FIN = '$';

export class Conjuntos {
  readonly nombres: Set<string>;
  readonly vacias = new Set<string>();
  readonly siguientes = new Map<string, Set<string>>();
  private readonly primeros = new Map<string, Set<string>>();

  constructor({ reglas }: Gramatica) {
    this.nombres = new Set(reglas.map((r) => r.de));
    for (const nombre of this.nombres) {
      this.primeros.set(nombre, new Set());
      this.siguientes.set(nombre, new Set());
    }
    this.siguientes.get("S'")?.add(FIN);
    hastaQueNoCambie(() => {
      let nuevas = 0;
      for (const { de, partes } of reglas) {
        const [suyas, puedeFaltar] = this.first(partes);
        nuevas += mete(this.primeros.get(de), suyas);
        if (puedeFaltar) nuevas += mete(this.vacias, new Set([de]));
      }
      return nuevas;
    });
    hastaQueNoCambie(() => {
      let nuevas = 0;
      for (const { de, partes } of reglas)
        partes.forEach((parte, i) => {
          const [detras, puedeFaltar] = this.first(partes.slice(i + 1));
          const suyas = this.siguientes.get(parte);
          nuevas += mete(suyas, detras);
          if (puedeFaltar)
            nuevas += mete(suyas, this.siguientes.get(de) ?? new Set());
        });
      return nuevas;
    });
  }

  /** Por qué fichas pueden empezar `partes`, y si pueden quedar vacías. */
  first(partes: readonly string[]): [Set<string>, boolean] {
    const suyas = new Set<string>();
    for (const parte of partes) {
      const primeros = this.primeros.get(parte);
      if (!primeros) return [suyas.add(parte), false]; // es una ficha
      mete(suyas, primeros);
      if (!this.vacias.has(parte)) return [suyas, false];
    }
    return [suyas, true];
  }
}

function mete(en: Set<string> | undefined, que: Set<string>): number {
  const antes = en?.size ?? 0;
  for (const uno of que) en?.add(uno);
  return (en?.size ?? 0) - antes;
}
function hastaQueNoCambie(vuelta: () => number): void {
  while (vuelta() > 0);
}
