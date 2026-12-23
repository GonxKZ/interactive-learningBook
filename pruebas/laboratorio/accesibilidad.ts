/** Lo que encuentra axe en una página con dibujos que se tocan. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/**
 * Los fallos que encuentra axe. Se le quita uno: que el texto de una pieza no esté en su nombre accesible. Pide que
 * se pueda decir en voz alta lo que pone en un botón, y lo que lleva escrito una pieza no es su nombre sino un dato
 * («copia 1»); el nombre completo («La copia del hilo 1: 1») lo pone el banco.
 */
export async function fallosDeAccesibilidad(pagina: Page, donde = 'main'): Promise<readonly string[]> {
  const { violations } = await new AxeBuilder({ page: pagina }).include(donde).analyze();
  return violations.flatMap(({ id, nodes }) =>
    nodes
      .filter(({ html }) => id !== 'label-content-name-mismatch' || !/^<[^>]* data-pieza=/u.test(html))
      .map(({ html }) => `${id}: ${html}`),
  );
}
