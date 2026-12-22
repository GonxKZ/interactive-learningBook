/**
 * Una lámina no puede cambiar de alto mientras se la toca: en el libro movería de hoja lo que viene detrás. Aquí se
 * mide cada una antes y después de que el lector cambie la historia, y en cada paso de la nueva, en todas las mesas que
 * tienen dibujo. Vale para las que lleguen, sin apuntarlas en ningún sitio.
 */
import { expect, test } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/laboratorio/Todas.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

interface Medida {
  /** Lo que ha hecho el lector y ha cambiado la historia. */
  readonly cambios: number;
  /** Lo que ha cambiado de alto, y lo que no se puede leer entero. */
  readonly saltos: readonly string[];
}

/**
 * Se ejecuta en la página, que es mucho más rápido que mandar cada toque desde fuera. Prueba, desde la historia del
 * libro cada vez, todo lo que el lector puede cambiar: los ajustes, lo que ofrece la leyenda y los botones del dibujo,
 * al empezar, a la mitad y al final.
 */
async function tocarla(figura: Element): Promise<Medida> {
  const visibles = <E extends HTMLElement>(donde: string, clase: new () => E): readonly E[] =>
    [...figura.querySelectorAll(`estratos-banco ${donde}`)].flatMap((uno) =>
      uno instanceof clase && uno.checkVisibility({ visibilityProperty: true }) && !uno.matches(':disabled')
        ? [uno]
        : [],
    );
  const boton = (nombre: string): HTMLElement | undefined =>
    visibles('button', HTMLElement).find(
      (uno) => uno.textContent.trim().toLocaleLowerCase('es') === nombre.toLocaleLowerCase('es'),
    );
  const alto = (): number => figura.getBoundingClientRect().height;
  const paso = (): string => figura.querySelector('.banco__paso')?.textContent ?? '';
  /** React dibuja en cuanto acaba el turno en el que se ha tocado algo. */
  const dibujada = (): Promise<void> =>
    new Promise((lista) => {
      setTimeout(lista);
    });
  const escribir = (campo: HTMLInputElement | HTMLTextAreaElement, valor: string): void => {
    // React recuerda el último valor que puso él. Para que note el cambio hay que ponerlo como lo pone el navegador.
    const clase = campo instanceof HTMLInputElement ? HTMLInputElement : HTMLTextAreaElement;
    Reflect.getOwnPropertyDescriptor(clase.prototype, 'value')?.set?.call(campo, valor);
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const enLaTira = async (donde: (tira: HTMLInputElement) => number): Promise<void> => {
    const [tira] = visibles('.tira input', HTMLInputElement);
    if (tira === undefined) return;
    escribir(tira, String(donde(tira)));
    await dibujada();
  };

  const deAntes = alto();
  /** De cada cosa que se hace, solo el primero: con él basta para encontrarlo. */
  const saltos = new Map<string, string>();
  const medir = (cuando: string): void => {
    // Lo que no cabe en su hueco tiene que poder leerse dándole la vuelta, y ninguna cara puede cortar un renglón.
    for (const caras of visibles('.hueco__caras', HTMLElement)) {
      const sigue = caras.scrollWidth > caras.clientWidth + 1;
      const seCorta = caras.scrollHeight > caras.clientHeight + 1;
      if (seCorta || (sigue && caras.parentElement?.querySelector('.hueco__vuelta') === null)) {
        saltos.set(
          `${cuando}: no se lee entero`,
          `${cuando}, ${paso()}: no se lee entero «${caras.textContent}»`,
        );
      }
    }
    const ahora = alto();
    if (Math.abs(ahora - deAntes) < 0.01 || saltos.has(cuando)) return;
    saltos.set(cuando, `${cuando}, ${paso()}: de ${deAntes.toFixed(1)} a ${ahora.toFixed(1)}`);
  };

  /** Unas cuantas de todo el largo de la lista, con la primera y la última: hay dibujos con cientos de botones. */
  const repartidas = <T>(lista: readonly T[], cuantas: number): readonly T[] =>
    lista.filter(
      (_, lugar) =>
        lista.length <= cuantas ||
        Math.floor((lugar * (cuantas - 1)) / (lista.length - 1)) !==
          Math.floor(((lugar - 1) * (cuantas - 1)) / (lista.length - 1)),
    );

  interface Cambio {
    readonly cuando: string;
    readonly hacer: () => void;
  }
  const tocar = (cuando: string, uno: HTMLElement): Cambio => ({
    cuando,
    hacer: () => {
      uno.click();
    },
  });
  /** Lo que se puede hacer ahora. Se vuelve a buscar cada vez, porque la lámina se dibuja otra vez. */
  const posibles = (deCada: number): readonly Cambio[] =>
    [
      visibles(
        '.banco-ajustes input:is([type="radio"]:not(:checked), [type="checkbox"])',
        HTMLInputElement,
      ).map((uno) => tocar(`al elegir «${uno.closest('label')?.textContent ?? ''}»`, uno)),
      visibles('.banco-ajustes input[type="range"]', HTMLInputElement).flatMap((uno) =>
        [uno.min, uno.max].map((valor) => ({
          cuando: `al llevar «${uno.labels?.[0]?.textContent ?? ''}» a ${valor}`,
          hacer: () => {
            escribir(uno, valor);
          },
        })),
      ),
      visibles('.banco-ajustes textarea', HTMLTextAreaElement).flatMap((uno) =>
        // Lo mismo con un renglón de más, que vale, y algo que casi nunca vale.
        [`${uno.value}\n`, '¿?'].map((valor) => ({
          cuando: `al escribir «${valor.trim()}»`,
          hacer: () => {
            escribir(uno, valor);
            uno.form?.requestSubmit();
          },
        })),
      ),
      visibles('.banco__acciones button', HTMLElement).map((uno) =>
        tocar(`al elegir «${uno.textContent}»`, uno),
      ),
      visibles('.banco__dibujo :is(button, input):not([data-pieza])', HTMLElement).map((uno) =>
        tocar(`al tocar «${uno.textContent}» en el dibujo`, uno),
      ),
    ].flatMap((deUnaClase) => repartidas(deUnaClase, deCada));

  boton('Prefiero mirar sin apostar')?.click();
  await dibujada();
  medir('al empezar a mirar');

  let cambios = 0;
  // Casi todo se cambia antes de empezar. Con la historia a medias, o acabada, basta con mirar que tampoco empuja.
  for (const { parte, deCada, pasos } of [
    { parte: 0, deCada: 6, pasos: 10 },
    { parte: 0.5, deCada: 2, pasos: 0 },
    { parte: 1, deCada: 2, pasos: 0 },
  ]) {
    const situarse = (): Promise<void> => enLaTira((tira) => Math.round(Number(tira.max) * parte));
    await situarse();
    for (let cual = 0; ; cual += 1) {
      const una = posibles(deCada)[cual];
      if (una === undefined) break;
      const { cuando, hacer } = una;
      hacer();
      await dibujada();
      medir(cuando);
      if (boton('Borra lo último') === undefined) continue;
      cambios += 1;
      for (let dados = 0; dados < pasos; dados += 1) {
        await enLaTira((tira) => Math.min(Number(tira.max), tira.valueAsNumber + 1));
        medir(`${cuando} y seguir`);
      }
      await enLaTira((tira) => Number(tira.max));
      medir(`${cuando} e ir al final`);
      boton('Que siga')?.click();
      await dibujada();
      medir(`${cuando} y dejar que siga`);
      boton('vuelve a la del libro')?.click();
      await dibujada();
      medir(`${cuando} y volver a la del libro`);
      await situarse();
    }
  }
  return { cambios, saltos: [...saltos.values()] };
}

for (const ancho of [320, 390, 768, 1024, 1440]) {
  test(`a ${ancho} píxeles ninguna lámina cambia de alto cuando el lector cambia la historia`, async ({
    page,
  }) => {
    test.setTimeout(600_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: ancho, height: 900 });
    await page.goto(sitio?.url ?? '');
    const figuras = page.locator('figure[data-mesa]');
    const cambiosDe = new Map<string, number>();
    const saltos: string[] = [];
    for (let cual = 0; cual < (await figuras.count()); cual += 1) {
      const figura = figuras.nth(cual);
      const [mesa, escena] = [
        await figura.getAttribute('data-mesa'),
        await figura.getAttribute('data-escena'),
      ];
      await figura.scrollIntoViewIfNeeded();
      await expect(figura.locator('estratos-banco')).toHaveAttribute('data-viva', '', { timeout: 60_000 });
      const medida = await figura.evaluate(tocarla);
      cambiosDe.set(mesa ?? '', (cambiosDe.get(mesa ?? '') ?? 0) + medida.cambios);
      saltos.push(...medida.saltos.map((salto) => `${mesa ?? ''}/${escena ?? ''}: ${salto}`));
    }
    expect(saltos).toEqual([]);
    // Si en una mesa no se encuentra nada que cambiar, esta prueba no estaría mirando nada.
    expect([...cambiosDe].filter(([, cuantos]) => cuantos === 0)).toEqual([]);
  });
}
