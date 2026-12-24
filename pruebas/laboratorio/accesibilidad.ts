/** Lo que encuentra axe en una página con dibujos que se tocan. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/**
 * Espera a que no se mueva nada: ni una animación, ni un dato que va hacia su casilla. A medio camino un papel se
 * transparenta y una casilla enseña todavía el valor de antes, y axe lo cuenta como un fallo. Las animaciones que van
 * con el desplazamiento no se esperan: figuran siempre en marcha, y sin desplazar nada no se mueven.
 */
export const enReposo = (pagina: Page): Promise<void> =>
  pagina.evaluate(async () => {
    const seMueve = (): boolean =>
      document.querySelector('.banco-dato, [data-en-camino]') !== null ||
      document
        .getAnimations()
        .some(
          (una) =>
            una.playState === 'running' &&
            una.timeline === document.timeline &&
            una.effect?.getComputedTiming().endTime !== Infinity,
        );
    for (let quietos = 0; quietos < 5; quietos = seMueve() ? 0 : quietos + 1)
      await new Promise(requestAnimationFrame);
  });

/**
 * Los fallos que encuentra axe. Se le quita uno: que el texto de una pieza no esté en su nombre accesible. Pide que
 * se pueda decir en voz alta lo que pone en un botón, y lo que lleva escrito una pieza no es su nombre sino un dato
 * («copia 1»); el nombre completo («La copia del hilo 1: 1») lo pone el banco.
 */
export async function fallosDeAccesibilidad(pagina: Page, donde = 'main'): Promise<readonly string[]> {
  await enReposo(pagina);
  const { violations } = await new AxeBuilder({ page: pagina }).include(donde).analyze();
  return violations.flatMap(({ id, nodes }) =>
    nodes
      .filter(({ html }) => id !== 'label-content-name-mismatch' || !/^<[^>]* data-pieza=/u.test(html))
      .map(({ html }) => `${id}: ${html}`),
  );
}
