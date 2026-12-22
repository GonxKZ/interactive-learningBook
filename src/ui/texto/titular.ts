import { bordesDe, separarEnTitular, vaEntero } from '#dominio/texto/uniones.ts';
import { escapar } from '#ui/evidencia/codigo/html.ts';

const entero = (dentro: string): string => `<span class="entero">${dentro}</span>`;

/**
 * Un título o una frase del plan, en HTML: no parte «Cortex-M4» por el guion ni separa «2 ns». En el plan solo
 * se marca el código, entre acentos graves. Un asterisco o un corchete son lo que parecen: «T * x», «[[nodiscard]]».
 */
export function titularHtml(titular: string): string {
  const trozos = titular.split(/`([^`]+)`/u);
  const esCodigo = (lugar: number): boolean => lugar % 2 === 1;
  const codigoCorto = (lugar: number): boolean => esCodigo(lugar) && vaEntero(trozos[lugar] ?? '');
  return trozos
    .map((trozo, lugar) => {
      if (esCodigo(lugar)) {
        const codigo = `<code>${escapar(trozo)}</code>`;
        if (!codigoCorto(lugar)) return codigo;
        // La puntuación pegada a un código corto va con él, para que no se separen.
        const { apertura } = bordesDe(trozos[lugar - 1] ?? '');
        const { cierre } = bordesDe(trozos[lugar + 1] ?? '');
        return entero(escapar(apertura) + codigo + escapar(cierre));
      }
      const { cierre, cuerpo, apertura } = bordesDe(trozo);
      const suyo = [codigoCorto(lugar - 1) ? '' : cierre, cuerpo, codigoCorto(lugar + 1) ? '' : apertura];
      return separarEnTitular(suyo.join(''))
        .map(({ texto, junto }) => (junto ? entero(escapar(texto)) : escapar(texto)))
        .join('');
    })
    .join('');
}

/** La misma frase sin marcas, para donde no hay letra de código, como la descripción de la página. */
export function sinMarcas(titular: string): string {
  return titular.replace(/`([^`]+)`/gu, '$1');
}
