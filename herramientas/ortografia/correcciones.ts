/**
 * Las correcciones de `datos/ortografia/grafo.es.json` y lo que se les exige.
 *
 * El archivo es `{ "<id>": { "<campo original>": "<texto corregido>" } }` y solo lleva los textos que
 * cambian. Los identificadores y los campos van en orden para que cada cambio se lea en un diff.
 */
import { z } from 'zod';
import { leerConEsquema } from './esquema.ts';
import { componer, type GrafoLeido, type Textos } from './grafo.ts';
import { dondeDifieren } from '../../src/domain/hipergrafo/ortografia.ts';

/** Identificador del elemento → campo original en inglés → texto corregido, en el orden del archivo. */
export type Correcciones = ReadonlyMap<string, ReadonlyMap<string, string>>;

const ArchivoDeCorrecciones = z.record(z.string(), z.record(z.string(), z.string()));

export function leerCorrecciones(datos: unknown): Correcciones {
  const archivo = leerConEsquema(ArchivoDeCorrecciones, datos, 'El archivo de correcciones');
  return new Map(Object.entries(archivo).map(([id, campos]) => [id, new Map(Object.entries(campos))]));
}

/** Lo que se comprueba sin el grafo original: orden, elementos vacíos y normalización. */
export function defectosDeForma(correcciones: Correcciones): readonly string[] {
  const defectos: string[] = [];
  const idFueraDeSitio = primeraFueraDeOrden([...correcciones.keys()]);
  if (idFueraDeSitio !== undefined) {
    defectos.push(
      `Los identificadores deben ir en orden alfabético; el primero fuera de sitio es «${idFueraDeSitio}».`,
    );
  }
  for (const [id, campos] of correcciones) {
    if (campos.size === 0) defectos.push(`${id}: no corrige ningún campo; sobra.`);
    const campoFueraDeSitio = primeraFueraDeOrden([...campos.keys()]);
    if (campoFueraDeSitio !== undefined) {
      defectos.push(
        `${id}: los campos deben ir en orden alfabético; el primero fuera de sitio es «${campoFueraDeSitio}».`,
      );
    }
    for (const [campo, texto] of campos) {
      if (texto.normalize('NFC') !== texto) {
        defectos.push(`${id} · ${campo}: el texto no está normalizado en NFC.`);
      }
    }
  }
  return defectos;
}

/** Lo que se comprueba contra el grafo original: que exista, que respete el invariante y que haga falta. */
export function defectosContraElGrafo(grafo: GrafoLeido, correcciones: Correcciones): readonly string[] {
  const defectos: string[] = [];
  for (const [id, campos] of correcciones) {
    const originales = grafo.textos.get(id);
    if (originales === undefined) {
      defectos.push(`«${id}» no está en el grafo.`);
      continue;
    }
    for (const [campo, corregido] of campos) {
      const original = originales.get(campo);
      if (original === undefined) {
        defectos.push(`${id} · ${campo}: no es un campo de texto de este elemento.`);
        continue;
      }
      const diferencia = dondeDifieren(original, corregido);
      if (diferencia !== null) {
        defectos.push(
          `${id} · ${campo}: cambia algo más que tildes y signos de apertura ` +
            `(«${diferencia.original}» en el original, «${diferencia.corregido}» en la corrección).`,
        );
      } else if (corregido === original) {
        defectos.push(`${id} · ${campo}: es idéntico al original; sobra.`);
      }
    }
  }
  const corregido = (id: string, campo: string, original: string): string =>
    correcciones.get(id)?.get(campo) ?? original;
  for (const { id, rationale, origen, destino } of grafo.compuestas) {
    const esperado = componer(
      corregido(origen.id, 'evolutionary_arc', origen.arco),
      corregido(origen.id, 'new_limit_or_cost', origen.limite),
      corregido(destino.id, 'mechanism_or_pattern', destino.mecanismo),
    );
    if (corregido(id, 'rationale', rationale) !== esperado) {
      defectos.push(
        `${id} · rationale: se escribió juntando textos de ${origen.id} y ${destino.id}, ` +
          'así que debe llevar sus mismas correcciones.',
      );
    }
  }
  return defectos;
}

/** Los textos que verá el lector: los del grafo con las correcciones puestas. */
export function aplicar(textos: Textos, correcciones: Correcciones): Textos {
  const finales = new Map<string, ReadonlyMap<string, string>>();
  for (const [id, campos] of textos) {
    const corregidos = correcciones.get(id);
    finales.set(id, corregidos === undefined ? campos : new Map([...campos, ...corregidos]));
  }
  return finales;
}

/** La primera clave que no ocupa su sitio en el orden alfabético (por unidades UTF-16, como `sort`). */
function primeraFueraDeOrden(claves: readonly string[]): string | undefined {
  const ordenadas = [...claves].sort();
  return claves.find((clave, i) => clave !== ordenadas[i]);
}
