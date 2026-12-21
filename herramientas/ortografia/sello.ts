/**
 * El sello de las correcciones (`datos/ortografia/sello.json`). Es provisional: cuando la instantánea
 * de la biblioteca guarde los textos originales del grafo, la integración continua comparará con ella y
 * el sello sobrará.
 *
 * La integración continua no tiene la biblioteca, así que no puede comparar cada corrección con su
 * texto original. El sello guarda la huella de los esqueletos de esos textos originales (el texto sin
 * las marcas que la regla deja poner), tomada con la biblioteca en disco. Sin la biblioteca, la orden
 * calcula la huella de los esqueletos de las correcciones y la compara con la guardada.
 *
 * Así se descubre un descuido: un carácter cambiado, añadido o quitado, o una marca que la regla no
 * admite, en un archivo que nadie ha vuelto a sellar. No nota que se ponga o se quite una tilde, una
 * eñe o una diéresis, porque el esqueleto no las lleva. Y no sirve contra un cambio hecho a propósito:
 * la huella sale solo de las correcciones, y quien cambie una letra puede calcularla otra vez. Por eso
 * un PR que toque `datos/ortografia/` se comprueba con la biblioteca en disco antes de fusionarlo
 * (docs/guias/revisar.md).
 */
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { type Correcciones } from './correcciones.ts';
import { leerConEsquema } from './esquema.ts';
import { type GrafoLeido } from './grafo.ts';
import { esqueleto } from '../../src/domain/hipergrafo/ortografia.ts';

export interface Sello {
  /** SHA-256 del archivo GRAFO_RELACIONAL_Y_CRONOLOGIA.json con el que se comprobó todo. */
  readonly sha256DelGrafo: string;
  /**
   * SHA-256 de la lista de [id, campo, esqueleto] de los textos corregidos, en el orden del archivo
   * (que es alfabético), escrita con JSON.stringify.
   */
  readonly sha256DeLosEsqueletos: string;
  readonly textosCorregidos: number;
}

const SHA256 = z.string().regex(/^[0-9a-f]{64}$/u);
const ArchivoDeSello = z.object({
  sha256DelGrafo: SHA256,
  sha256DeLosEsqueletos: SHA256,
  textosCorregidos: z.int().min(0),
});

type Entrada = readonly [id: string, campo: string, esqueleto: string];

export function sha256(contenido: string | Uint8Array): string {
  return createHash('sha256').update(contenido).digest('hex');
}

export function leerSello(datos: unknown): Sello {
  return leerConEsquema(ArchivoDeSello, datos, 'El sello');
}

/** La huella de los esqueletos de unas correcciones; no necesita el grafo original. */
export function huellaDeLosEsqueletos(correcciones: Correcciones): string {
  return huella(
    [...correcciones].flatMap(([id, campos]) =>
      [...campos].map(([campo, texto]): Entrada => [id, campo, esqueleto(texto)]),
    ),
  );
}

/** Sella con los esqueletos de los textos originales que las correcciones sustituyen. */
export function sellar(grafo: GrafoLeido, correcciones: Correcciones, sha256DelGrafo: string): Sello {
  const entradas = [...correcciones].flatMap(([id, campos]) =>
    [...campos.keys()].map((campo): Entrada => {
      const original = grafo.textos.get(id)?.get(campo);
      if (original === undefined) {
        throw new Error(`No se puede sellar: ${id} · ${campo} no está en el grafo.`);
      }
      return [id, campo, esqueleto(original)];
    }),
  );
  return { sha256DelGrafo, sha256DeLosEsqueletos: huella(entradas), textosCorregidos: entradas.length };
}

export function defectosContraElSello(sello: Sello, correcciones: Correcciones): readonly string[] {
  const textos = [...correcciones.values()].reduce((suma, campos) => suma + campos.size, 0);
  if (
    huellaDeLosEsqueletos(correcciones) === sello.sha256DeLosEsqueletos &&
    textos === sello.textosCorregidos
  ) {
    return [];
  }
  return [
    `Las correcciones ya no corresponden al sello (${String(textos)} textos ahora, ` +
      `${String(sello.textosCorregidos)} al sellar). Si el cambio es tuyo, compruébalo contra el grafo ` +
      'original y vuelve a sellar con «node herramientas/ortografia/comprobar.ts --sellar».',
  ];
}

function huella(entradas: readonly Entrada[]): string {
  return sha256(JSON.stringify(entradas));
}
