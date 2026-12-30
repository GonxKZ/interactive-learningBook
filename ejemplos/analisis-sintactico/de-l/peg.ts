import { leerPeg, type Parte } from './notacion.ts';

/** Una regla que ha encajado desde una letra hasta otra. */
export interface Tramo {
  regla: string;
  desde: number;
  fin: number;
  hijos: Tramo[];
}
type Trozo = { fin: number; hijos: Tramo[] };

export interface Lectura {
  arbol: Tramo | null;
  llamadas: number; // cuántas veces se ha empezado una regla
  memoria: ReadonlyMap<string, Trozo | null>;
}

export function lee(
  gramatica: string,
  texto: string,
  conMemoria = true,
): Lectura {
  const reglas = leerPeg(gramatica);
  const inicio = [...reglas.keys()][0] ?? '';
  const memoria = new Map<string, Trozo | null>();
  let llamadas = 0;

  // region: prueba
  /** Hasta dónde llega `p` desde la letra `i`, o `null` si no encaja. */
  function prueba(p: Parte, i: number): Trozo | null {
    switch (p.clase) {
      case 'letras':
        p.forma.lastIndex = i;
        if (!p.forma.test(texto)) return null;
        return { fin: p.forma.lastIndex, hijos: [] };
      case 'nombre':
        return regla(p.nombre, i);
      case 'primera':
        for (const una of p.partes) {
          const trozo = prueba(una, i);
          if (trozo !== null) return trozo; // las demás ya no se miran
        }
        return null;
      case 'seguidas': {
        let trozo: Trozo = { fin: i, hijos: [] };
        for (const una of p.partes) {
          const otro = prueba(una, trozo.fin);
          if (otro === null) return null;
          trozo = junta(trozo, otro);
        }
        return trozo;
      }
      case 'repetida': {
        let [trozo, veces]: [Trozo, number] = [{ fin: i, hijos: [] }, 0];
        while (veces < p.maximo) {
          const otro = prueba(p.dentro, trozo.fin);
          if (otro === null) break;
          [trozo, veces] = [junta(trozo, otro), veces + 1];
        }
        return veces >= p.minimo ? trozo : null;
      }
      case 'mira': // mira lo que viene y se queda donde estaba
        return (prueba(p.dentro, i) !== null) === p.quiere
          ? { fin: i, hijos: [] }
          : null;
    }
  }
  // endregion

  // region: memoria
  function regla(nombre: string, i: number): Trozo | null {
    const clave = `${nombre} ${i}`;
    const sabido = memoria.get(clave);
    if (sabido !== undefined) return sabido;
    llamadas += 1;
    const suya = reglas.get(nombre);
    if (suya === undefined) throw new Error(`no hay regla ${nombre}`);
    const dentro = prueba(suya, i);
    const trozo = dentro && {
      fin: dentro.fin,
      hijos: [{ regla: nombre, desde: i, ...dentro }],
    };
    if (conMemoria) memoria.set(clave, trozo);
    return trozo;
  }
  // endregion

  const [arbol = null] = regla(inicio, 0)?.hijos ?? [];
  return { arbol, llamadas, memoria };
}

const junta = (a: Trozo, b: Trozo): Trozo => ({
  fin: b.fin,
  hijos: [...a.hijos, ...b.hijos],
});
