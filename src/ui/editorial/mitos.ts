/** Lo que `<Mito>` necesita para dibujarse y lo que se le comprueba al construir. */
import type { EjemploComprobado } from '#aplicacion/libro/libro.ts';
import { esIdMito } from '#dominio/compartido/identificadores.ts';
import { cumple } from '#dominio/evidencia/evidencia.ts';
import type { ResultadoDePaso } from '#dominio/evidencia/evidencia.ts';
import type { Mito } from '#dominio/mitos/mito.ts';
import { esperado } from './alcance.ts';
import type { Alcance } from './alcance.ts';
import { enumerar } from './cajon/citar.ts';

export interface MitoPreparado {
  readonly mito: Mito;
  /** Qué opción acertó al ejecutar el contraejemplo; `null` si no se sabe. */
  readonly acierta: number | null;
  /** El programa que se enseña; `null` si no se sabe cuál. */
  readonly archivo: string | null;
}

/** El mito, con la respuesta que dio el programa. `null` si no hay ningún mito con ese número. */
export async function prepararMito(alcance: Alcance, n: number): Promise<MitoPreparado | null> {
  const anotar = (problema: string, que: string): void => {
    alcance.anotar({ componente: 'Mito', atributo: 'n', valor: String(n), problema, esperado: que });
  };
  const { mitos } = alcance.libro.contenido;
  const mito = esIdMito(n) ? mitos.get(n) : undefined;
  if (mito === undefined) {
    const hay = [...mitos.keys()].sort((a, b) => a - b).map(String);
    const lista =
      hay.length === 0
        ? 'Todavía no hay ninguno.'
        : hay.length === 1
          ? `Hay uno: ${enumerar(hay)}.`
          : `Hay ${hay.length}: ${enumerar(hay)}.`;
    anotar(`no hay ningún mito ${n}`, `Se esperaba el número de un mito de contenido/mitos/. ${lista}`);
    return null;
  }
  if (!alcance.estrenar(`mito:${mito.id}`)) anotar('ya está en esta página', 'Se esperaba una sola vez.');
  for (const { recurso } of mito.citas) alcance.incluir(`recurso:${recurso}`);

  const { ejemplo, paso } = mito.contraejemplo;
  const comprobado = await comprobadoDe(alcance, mito, anotar);
  if (comprobado === null) return { mito, acierta: null, archivo: null };
  const archivo = archivoDe(comprobado, mito, anotar);
  const resultado = resultadoDe(comprobado, mito, anotar);
  if (resultado === null) return { mito, acierta: null, archivo };
  const aciertan = mito.reto.opciones.flatMap(({ ocurriria }, lugar) =>
    cumple(ocurriria, resultado) ? [lugar] : [],
  );
  const [unica, otra] = aciertan;
  if (unica !== undefined && otra === undefined) return { mito, acierta: unica, archivo };
  anotar(
    `${unica === undefined ? 'ninguna opción describe' : `${aciertan.length} opciones describen`} lo que ocurrió en el paso «${paso}» de «${ejemplo}»`,
    'Se esperaba que lo describiera una y solo una.',
  );
  return { mito, acierta: null, archivo };
}

type Anotar = (problema: string, que: string) => void;

async function comprobadoDe(
  { evidencia }: Alcance,
  { contraejemplo: { ejemplo } }: Mito,
  anotar: Anotar,
): Promise<EjemploComprobado | null> {
  if (evidencia === null) return null;
  const comprobado = await evidencia.ejemplo(ejemplo).catch(() => null);
  if (comprobado === null) {
    anotar(
      `no hay resultados guardados de su contraejemplo, «${ejemplo}»`,
      'Se esperaba un ejemplo de ejemplos/ que se haya ejecutado con pnpm ejemplos.',
    );
  }
  return comprobado;
}

/** El único archivo del ejemplo o el que diga el mito. Con varios no se elige por él: se enseñaría otro programa. */
function archivoDe(
  { manifiesto: { archivos } }: EjemploComprobado,
  { contraejemplo: { ejemplo, archivo } }: Mito,
  anotar: Anotar,
): string | null {
  const [unico, otro] = archivos;
  if (archivo === undefined) {
    if (otro === undefined) return unico;
    anotar(
      `«${ejemplo}» tiene ${archivos.length} archivos y no dice cuál enseña`,
      `Se esperaba contraejemplo.archivo, con uno de ellos: ${enumerar(archivos.map((uno) => `«${uno}»`))}.`,
    );
    return null;
  }
  if (archivos.includes(archivo)) return archivo;
  anotar(
    `«${ejemplo}» no tiene ningún archivo «${archivo}»`,
    esperado('uno de los suyos', archivo, archivos),
  );
  return null;
}

function resultadoDe(
  { resultado: { pasos } }: EjemploComprobado,
  { contraejemplo: { paso } }: Mito,
  anotar: Anotar,
): ResultadoDePaso | null {
  const resultado = pasos.find(({ id }) => id === paso);
  if (resultado !== undefined) return resultado;
  anotar(
    `su contraejemplo no tiene ningún paso «${paso}»`,
    esperado(
      'uno de sus pasos',
      paso,
      pasos.map(({ id }) => id),
    ),
  );
  return null;
}
