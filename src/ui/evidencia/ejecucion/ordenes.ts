/**
 * Una línea con un bucle dentro, partida en órdenes sueltas con sus saltos, para poder recorrerla vuelta a vuelta.
 * Entre dos órdenes C ya lo ha hecho todo: son los sitios en los que puede pararse el depurador.
 */
import { NoSeSabe } from './expresiones.ts';
import type { Simbolo } from './expresiones.ts';
import { DE_LIBRERIA, huecosDeFlujo } from './impresion.ts';
import { ABRE, ASIGNACIONES, CIERRA, hastaElFinal, pareja, RESERVADAS } from './reparto.ts';
import type { Tramo } from './reparto.ts';

export type Orden =
  | { readonly clase: 'haz'; readonly tramo: Tramo }
  /** Un `printf` entero, o un hueco de `cout`. */
  | { readonly clase: 'imprime'; readonly tramo: Tramo; readonly flujo: boolean }
  /** Si no se cumple, salta. */
  | { readonly clase: 'si'; readonly tramo: Tramo; readonly siNo: Salto }
  | { readonly clase: 'salta'; readonly a: Salto }
  | { readonly clase: 'vuelve'; readonly tramo: Tramo | null };

/** El lugar de otra orden. Se sabe cuando ya se ha leído todo lo de en medio. */
interface Salto {
  lugar: number;
}

/** Lo que no se sigue: saltos a otra parte, o que solo se hace una vez en todo el programa. */
const NO_SE_SIGUEN = new Set(
  'switch case default goto try catch throw using typedef static constexpr co_await co_yield co_return'.split(
    ' ',
  ),
);
const DE_TIPO = new Set(['*', '::', '<', '>']);
const TRAS_LA_CABECERA = new Set(['const', 'noexcept', 'override', 'final']);

class Lectura {
  readonly #simbolos: readonly Simbolo[];
  readonly #ordenes: Orden[] = [];
  readonly #bucles: { readonly salir: Salto; readonly seguir: Salto }[] = [];
  #lugar = 0;

  constructor(simbolos: readonly Simbolo[]) {
    this.#simbolos = simbolos;
  }

  todas(): readonly Orden[] {
    this.#saltarCabecera();
    while (this.#lugar < this.#simbolos.length && this.#texto() !== '}') this.#sentencia();
    // Lo que se cierra al final se abrió en otra línea.
    while (this.#tomar('}'));
    if (this.#lugar < this.#simbolos.length) throw new NoSeSabe();
    return this.#ordenes;
  }

  /** Una función escrita entera en la línea: `int suma(int n) { … }`. Lo que se hace empieza en su llave. */
  #saltarCabecera(): void {
    const abre = this.#simbolos.findIndex(({ texto }) => texto === '(');
    const delante = this.#simbolos.slice(0, Math.max(0, abre));
    const deTipo = delante.every(
      ({ clase, texto }) => clase === 'nombre' || DE_TIPO.has(texto) || texto === '&',
    );
    const nombres = delante.filter(({ clase }) => clase === 'nombre');
    if (!deTipo || nombres.length < 2 || nombres.some(({ texto }) => RESERVADAS.has(texto))) return;
    let llave = pareja(this.#simbolos, abre, 1) + 1;
    while (TRAS_LA_CABECERA.has(this.#texto(llave))) llave++;
    if (this.#texto(llave) === '{') this.#lugar = llave + 1;
  }

  #texto(lugar = this.#lugar): string {
    return this.#simbolos[lugar]?.texto ?? '';
  }

  #tomar(texto: string): boolean {
    if (this.#texto() !== texto) return false;
    this.#lugar++;
    return true;
  }

  #exigir(texto: string): void {
    if (!this.#tomar(texto)) throw new NoSeSabe();
  }

  #marcar(salto: Salto): void {
    salto.lugar = this.#ordenes.length;
  }

  #sentencia(): void {
    const texto = this.#texto();
    // La línea se acaba a medias: el resto está más abajo.
    if (texto === '' || NO_SE_SIGUEN.has(texto)) throw new NoSeSabe();
    if (this.#tomar(';')) return;
    if (this.#tomar('{')) {
      while (!this.#tomar('}')) this.#sentencia();
    } else if (this.#tomar('if')) this.#si();
    else if (this.#tomar('while')) this.#mientras();
    else if (this.#tomar('do')) this.#hazMientras();
    else if (this.#tomar('for')) this.#para();
    else if (this.#tomar('break')) this.#saltarA('salir');
    else if (this.#tomar('continue')) this.#saltarA('seguir');
    else if (this.#tomar('return')) {
      const desde = this.#lugar;
      this.#lugar = hastaElFinal(this.#simbolos, desde);
      this.#ordenes.push({
        clase: 'vuelve',
        tramo: this.#lugar > desde ? { desde, hasta: this.#lugar } : null,
      });
      this.#exigir(';');
    } else {
      this.#lista(';');
      this.#exigir(';');
    }
  }

  #condicion(): Salto {
    this.#exigir('(');
    const cierre = pareja(this.#simbolos, this.#lugar - 1, 1);
    const siNo = { lugar: 0 };
    this.#preguntar({ desde: this.#lugar, hasta: cierre }, siNo);
    this.#lugar = cierre + 1;
    return siNo;
  }

  #preguntar(tramo: Tramo, siNo: Salto): void {
    // Con una coma o un punto y coma dentro, es más de una cosa.
    if (tramo.hasta <= tramo.desde || hastaElFinal(this.#simbolos, tramo.desde) !== tramo.hasta) {
      throw new NoSeSabe();
    }
    this.#ordenes.push({ clase: 'si', tramo, siNo });
  }

  #si(): void {
    const siNo = this.#condicion();
    this.#sentencia();
    if (!this.#tomar('else')) {
      this.#marcar(siNo);
      return;
    }
    const fin = { lugar: 0 };
    this.#ordenes.push({ clase: 'salta', a: fin });
    this.#marcar(siNo);
    this.#sentencia();
    this.#marcar(fin);
  }

  #cuerpo(bucle: { readonly salir: Salto; readonly seguir: Salto }): void {
    this.#bucles.push(bucle);
    this.#sentencia();
    this.#bucles.pop();
  }

  #saltarA(donde: 'salir' | 'seguir'): void {
    const bucle = this.#bucles.at(-1);
    if (bucle === undefined) throw new NoSeSabe();
    this.#ordenes.push({ clase: 'salta', a: bucle[donde] });
    this.#exigir(';');
  }

  #mientras(): void {
    const seguir = { lugar: this.#ordenes.length };
    const salir = this.#condicion();
    this.#cuerpo({ salir, seguir });
    this.#ordenes.push({ clase: 'salta', a: seguir });
    this.#marcar(salir);
  }

  #hazMientras(): void {
    const [principio, seguir, salir] = [{ lugar: this.#ordenes.length }, { lugar: 0 }, { lugar: 0 }];
    this.#cuerpo({ salir, seguir });
    this.#marcar(seguir);
    this.#exigir('while');
    const siNo = this.#condicion();
    this.#exigir(';');
    this.#ordenes.push({ clase: 'salta', a: principio });
    this.#marcar(siNo);
    this.#marcar(salir);
  }

  #para(): void {
    this.#exigir('(');
    const cierre = pareja(this.#simbolos, this.#lugar - 1, 1);
    if (this.#texto() !== ';') this.#lista(';');
    this.#exigir(';');
    const [vuelta, seguir, salir] = [{ lugar: this.#ordenes.length }, { lugar: 0 }, { lugar: 0 }];
    if (this.#texto() !== ';') {
      const hasta = hastaElFinal(this.#simbolos, this.#lugar);
      this.#preguntar({ desde: this.#lugar, hasta }, salir);
      this.#lugar = hasta;
    }
    this.#exigir(';');
    const paso = this.#lugar;
    this.#lugar = cierre + 1;
    this.#cuerpo({ salir, seguir });
    const despues = this.#lugar;
    this.#marcar(seguir);
    this.#lugar = paso;
    if (paso < cierre) this.#lista(')');
    if (this.#lugar !== cierre) throw new NoSeSabe();
    this.#lugar = despues;
    this.#ordenes.push({ clase: 'salta', a: vuelta });
    this.#marcar(salir);
  }

  /** Lo que va separado por comas: `i = 0, j = 9`, `int a = 1, *p = v`. */
  #lista(final: string): void {
    let declara = false;
    do {
      const tramo = { desde: this.#lugar, hasta: hastaElFinal(this.#simbolos, this.#lugar) };
      declara = this.#una(tramo, declara);
      this.#lugar = tramo.hasta;
    } while (this.#tomar(','));
    if (this.#texto() !== final) throw new NoSeSabe();
  }

  /** Una orden sin nada por dentro. Contesta si es una declaración: lo que venga detrás también lo es. */
  #una(tramo: Tramo, seguida: boolean): boolean {
    const { desde, hasta } = tramo;
    if (hasta <= desde) throw new NoSeSabe();
    if (this.#deSalida(tramo)) return false;
    const igual = this.#igual(tramo);
    const cabeza = this.#simbolos.slice(desde, igual ?? hasta);
    const corchete = cabeza.findIndex(({ texto }) => texto === '[');
    const nombre = (corchete < 0 ? cabeza.length : corchete) - 1;
    const antes = cabeza.slice(0, Math.max(0, nombre));
    const deTipo = antes.every(({ clase, texto }) => clase === 'nombre' || DE_TIPO.has(texto));
    const conTipo =
      deTipo &&
      antes[0]?.clase === 'nombre' &&
      cabeza[nombre]?.clase === 'nombre' &&
      antes.at(-1)?.texto !== '::';
    // Una referencia es otro nombre para lo mismo, y aquí no se sigue.
    if (antes[0]?.clase === 'nombre' && antes.at(-1)?.texto === '&') throw new NoSeSabe();
    if (!conTipo && !(seguida && deTipo)) {
      this.#ordenes.push({ clase: 'haz', tramo });
      return false;
    }
    if (igual === null) return true;
    if (corchete >= 0) throw new NoSeSabe();
    this.#ordenes.push({ clase: 'haz', tramo: { desde: desde + nombre, hasta } });
    return true;
  }

  #deSalida({ desde, hasta }: Tramo): boolean {
    const lugar = this.#texto(desde) === 'std' && this.#texto(desde + 1) === '::' ? desde + 2 : desde;
    if (this.#texto(lugar) === 'cout' && this.#texto(lugar + 1) === '<<') {
      const huecos = huecosDeFlujo(this.#simbolos, lugar + 2);
      if (huecos?.at(-1)?.hasta !== hasta) throw new NoSeSabe();
      for (const hueco of huecos) this.#ordenes.push({ clase: 'imprime', tramo: hueco, flujo: true });
      return true;
    }
    if (!DE_LIBRERIA.has(this.#texto(desde)) || this.#texto(desde + 1) !== '(') return false;
    if (pareja(this.#simbolos, desde + 1, 1) !== hasta - 1) return false;
    this.#ordenes.push({ clase: 'imprime', tramo: { desde, hasta }, flujo: false });
    return true;
  }

  /** Dónde está el `=` de fuera, si lo hay. */
  #igual({ desde, hasta }: Tramo): number | null {
    let abiertos = 0;
    for (let lugar = desde; lugar < hasta; lugar++) {
      const { clase, texto } = this.#simbolos[lugar] ?? { clase: 'signo', texto: '' };
      if (clase !== 'signo') continue;
      if (ABRE.has(texto)) abiertos++;
      else if (CIERRA.has(texto)) abiertos--;
      else if (abiertos === 0 && ASIGNACIONES.has(texto)) return lugar;
    }
    return null;
  }
}

/** Las órdenes de una línea entera, o `null` si hay algo que no se sabe seguir. */
export function ordenesDe(simbolos: readonly Simbolo[]): readonly Orden[] | null {
  try {
    return new Lectura(simbolos).todas();
  } catch (error) {
    if (error instanceof NoSeSabe) return null;
    throw error;
  }
}
