/**
 * Lo que enseña la lámina de una palabra. La página de un libro no se desplaza, así que se prueba primero con
 * todas las que tienen que ver con ella y, si no caben, con menos cada vez. Siempre se dice cuántas faltan.
 */
import type { Red } from '#dominio/ontologia/red.ts';

export interface Vista {
  readonly palabras: readonly string[];
  readonly aviso: string;
}

/** Con más, encima se dejan solo las que la piden directamente. */
const CABEN_ENCIMA = 40;

const cuantas = (numero: number): string => (numero === 1 ? '1 palabra' : `${numero} palabras`);

/** De más a menos palabras. La última es la palabra sola, que cabe siempre. */
export function vistasDe(red: Red, id: string): readonly Vista[] {
  const [antes, despues] = [red.antes(id), red.despues(id)];
  const sostenida =
    antes.length === 0
      ? 'no descansa sobre ninguna otra del glosario'
      : `descansa sobre ${cuantas(antes.length)}: ${antes.length === 1 ? 'empieza por ella' : 'léelas de abajo arriba'}`;
  const sostiene =
    despues.length === 0
      ? 'Ninguna otra la pide todavía.'
      : `Sin ella no se ${despues.length === 1 ? 'entendería' : 'entenderían'} ${cuantas(despues.length)}.`;
  const vista = (vecinas: readonly string[], salen: string): Vista => ({
    palabras: [id, ...new Set(vecinas.filter((otra) => otra !== id))],
    aviso: [`«${red.nombre(id)}» ${sostenida}.`, sostiene, salen, 'Tócala otra vez para leer su ficha.']
      .filter((frase) => frase !== '')
      .join(' '),
  });

  const directas = [...new Set([...red.necesita(id), ...red.necesitan(id)])].filter((otra) => otra !== id);
  // Primero se van las que menos palabras sostienen.
  const porPeso = directas.toSorted((a, b) => red.despues(b).length - red.despues(a).length);
  const total = new Set([...antes, ...despues].filter((otra) => otra !== id)).size;
  return [
    ...(despues.length <= CABEN_ENCIMA ? [vista([...antes, ...despues], '')] : []),
    ...(directas.length < total ? [vista(directas, 'Aquí salen solo las que se enlazan con ella.')] : []),
    ...directas.map((_, sobran) => {
      const salen = porPeso.slice(0, directas.length - sobran - 1);
      return vista(
        salen,
        salen.length === 0
          ? 'Las demás están en su ficha.'
          : `Aquí ${salen.length === 1 ? 'sale 1' : `salen ${salen.length}`} de las ${directas.length} que se enlazan con ella; las demás, en su ficha.`,
      );
    }),
  ];
}
