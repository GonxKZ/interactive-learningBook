/**
 * Junta en un solo nivel un montaje y los que lleva dentro, a la escala del de fuera.
 *
 * El grabado se hace de un solo nivel, y en la lámina de la sala el ordenador ya está a la vista encima de la mesa.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

function encajar(solido: Solido, escala: number, en: V3, delante: string): Solido {
  const veces = ([x, y, z]: V3): V3 => [x * escala, y * escala, z * escala];
  const sitio = (p: V3): V3 => {
    const [x, y, z] = veces(p);
    return [x + en[0], y + en[1], z + en[2]];
  };
  const impresos = solido.impresos?.map((impreso): Impreso => ({
    ...impreso,
    en: [impreso.en[0] * escala, impreso.en[1] * escala],
    cuerpo: impreso.cuerpo * escala,
  }));
  const comun = {
    id: `${delante}${solido.id}`,
    en: sitio(solido.en),
    ...(solido.canto !== undefined && { canto: solido.canto * escala }),
    ...(solido.copias !== undefined && { copias: { ...solido.copias, paso: veces(solido.copias.paso) } }),
    ...(impresos !== undefined && { impresos }),
  };
  switch (solido.forma) {
    case 'caja':
    case 'cilindro':
    case 'esfera':
      return { ...solido, ...comun, mide: veces(solido.mide) };
    case 'vaso':
      return { ...solido, ...comun, mide: veces(solido.mide), pared: solido.pared * escala };
    case 'hilo':
      return {
        ...solido,
        ...comun,
        hasta: sitio(solido.hasta),
        radio: solido.radio * escala,
        ...(solido.arco !== undefined && { arco: solido.arco * escala }),
      };
    case 'nube':
    case 'hoja':
      throw new Error(`No sé pasar «${solido.id}» a otra escala: es una ${solido.forma}`);
  }
}

/** `hondura` es cuántos niveles se juntan con el de fuera. Los de más adentro se dejan. */
export function aplanar(montaje: Montaje, hondura: number): Montaje {
  const { dentro, ...solo } = montaje;
  if (dentro === undefined || hondura <= 0) return solo;
  if (dentro.giro?.some((grados) => grados !== 0) === true)
    throw new Error(`Lo que hay en «${dentro.pieza}» está girado y no se puede juntar`);
  const interior = aplanar(dentro.montaje, hondura - 1);
  const escala = interior.metros / montaje.metros;
  return {
    ...solo,
    solidos: [
      ...solo.solidos.filter(({ id }) => id !== dentro.releva),
      ...interior.solidos.map((solido) => encajar(solido, escala, dentro.en, `${dentro.pieza}/`)),
    ],
  };
}
