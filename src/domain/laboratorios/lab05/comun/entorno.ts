/** Los nombres que se pueden usar en una expresión, sacados de las declaraciones de antes. */
import type { Analisis } from './analizador.ts';
import type { ClaseDeDeclarado, Declarado, Significado } from './significado.ts';
import { mismoTipo } from './tipos.ts';
import type { Tipo } from './tipos.ts';

export interface Conocido {
  readonly nombre: string;
  readonly que: ClaseDeDeclarado;
  readonly tipo: Tipo;
  readonly estatico: boolean;
  readonly mutable: boolean;
  readonly explicito: boolean;
  /** De una plantilla: sus tipos no se saben hasta que se deduzcan. */
  readonly enPlantilla: boolean;
  /** Si es una función, cuántos argumentos hay que darle: los que no tienen valor por omisión. */
  readonly obligatorios: number;
  /** Su primer parámetro es el objeto, escrito con `this`. */
  readonly conObjeto: boolean;
}

export type Nombres = ReadonlyMap<string, readonly Conocido[]>;

export interface Entorno {
  /** Las variables y funciones, con todas sus versiones. */
  readonly libres: Nombres;
  /** Lo que hay dentro de cada clase. */
  readonly clases: ReadonlyMap<string, Nombres>;
}

/** La clase en la que está escrita una declaración, o `null` si está fuera de todas. */
function claseDe({ nodo }: Declarado, { nodos, padres }: Analisis): string | null {
  for (let actual: string | null = nodo; actual !== null; actual = padres[actual] ?? null) {
    const suyo = nodos[actual];
    if (suyo?.regla === 'especificador' && suyo.clase === 'nombre' && suyo.miembros !== null)
      return suyo.nombre;
  }
  return null;
}

function loQueRecibe(
  { lectura }: Declarado,
  { nodos }: Analisis,
): Pick<Conocido, 'obligatorios' | 'conObjeto'> {
  const [capa] = lectura.capas;
  const deTipo = lectura.tipo?.clase === 'funcion' ? lectura.tipo.parametros.length : 0;
  if (capa?.clase !== 'funcion') return { obligatorios: deTipo, conObjeto: false };
  const conValor = capa.parametros.filter(({ nodo }) => {
    const suyo = nodos[nodo];
    return suyo?.regla === 'parametro' && suyo.porDefecto !== null;
  });
  return { obligatorios: deTipo - conValor.length, conObjeto: capa.parametros[0]?.esObjeto ?? false };
}

export function entornoDe(analisis: Analisis, { declarados }: Pick<Significado, 'declarados'>): Entorno {
  const libres = new Map<string, Conocido[]>();
  const clases = new Map<string, Map<string, Conocido[]>>();
  for (const declarado of declarados) {
    const { nombre, que, lectura, sueltas, enPlantilla } = declarado;
    const { tipo } = lectura;
    if (tipo === null || que === 'alias') continue;
    const conocido: Conocido = {
      nombre,
      que,
      tipo,
      estatico: sueltas.includes('static'),
      mutable: sueltas.includes('mutable'),
      explicito: sueltas.some((palabra) => palabra.startsWith('explicit')),
      enPlantilla,
      ...loQueRecibe(declarado, analisis),
    };
    const clase = claseDe(declarado, analisis);
    const suyos = clase === null ? libres : (clases.get(clase) ?? new Map<string, Conocido[]>());
    if (clase !== null) clases.set(clase, suyos);
    const anteriores = suyos.get(nombre) ?? [];
    // Declarar otra vez la misma función no añade otra versión.
    if (!anteriores.some((otro) => mismoTipo(otro.tipo, tipo))) suyos.set(nombre, [...anteriores, conocido]);
  }
  return { libres, clases };
}
