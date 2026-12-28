/**
 * Una lámina no puede cambiar de alto mientras se la toca: en el libro movería de hoja lo que viene detrás. Aquí se
 * mide cada una antes y después de que el lector cambie la historia, y en cada paso de la nueva, en todas las mesas que
 * tienen dibujo. Vale para las que lleguen, sin apuntarlas en ningún sitio.
 */
import { expect, test } from '@playwright/test';
import { repartirDibujos } from '../laboratorio/dibujos-que-se-miran.ts';
import { dibujadas } from '../laboratorio/hojas.ts';
import { servirMesas } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

/** Una mesa con muchas escenas pasa del minuto. El plazo está para que algo colgado acabe. */
const PLAZO = 300_000;
test.describe.configure({ timeout: PLAZO });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(PLAZO);
  sitio = await servirMesas();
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
  const delDibujo = (): readonly HTMLElement[] =>
    visibles('.banco__dibujo :is(button, input:not([type="range"])):not([data-pieza])', HTMLElement);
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
  const escribir = (
    campo: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
    valor: string,
  ): void => {
    // React recuerda el último valor que puso él. Para que note el cambio hay que ponerlo como lo pone el navegador.
    const clase = [HTMLInputElement, HTMLTextAreaElement, HTMLSelectElement].find(
      (una) => campo instanceof una,
    );
    if (clase === undefined) return;
    Reflect.getOwnPropertyDescriptor(clase.prototype, 'value')?.set?.call(campo, valor);
    for (const suceso of ['input', 'change']) campo.dispatchEvent(new Event(suceso, { bubbles: true }));
  };
  const enLaTira = async (donde: (tira: HTMLInputElement) => number): Promise<void> => {
    const [tira] = visibles('.tira input', HTMLInputElement);
    if (tira === undefined) return;
    escribir(tira, String(donde(tira)));
    await dibujada();
  };

  /** Al partir los renglones, el navegador redondea a 1/64 de píxel. Eso no lo ve nadie. */
  const IGUAL = 0.1;
  const deAntes = alto();
  /** Lo que medía cada cosa, para decir cuál ha cambiado. */
  const median = new Map(
    [...figura.querySelectorAll('.banco *')].map((una) => [una, una.getBoundingClientRect().height]),
  );
  const cambiadas = (): string => {
    const otras = [...median]
      .map(([una, media]) => ({ una, media, mide: una.getBoundingClientRect().height }))
      .filter(({ una, media, mide }) => una.isConnected && Math.abs(media - mide) > IGUAL);
    return otras
      .filter(({ una }) => !otras.some((otra) => otra.una !== una && una.contains(otra.una)))
      .slice(0, 4)
      .map(({ una, media, mide }) => {
        const nombre = `${una.localName}.${una.getAttribute('class') ?? una.getAttribute('data-pieza') ?? ''}`;
        return `${nombre} de ${media.toFixed(1)} a ${mide.toFixed(1)}`;
      })
      .join(', ');
  };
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
          `${cuando}, ${paso()}: no se lee entero «${caras.textContent}» (${caras.scrollWidth} × ${caras.scrollHeight} en ${caras.clientWidth} × ${caras.clientHeight})`,
        );
      }
    }
    const ahora = alto();
    if (Math.abs(ahora - deAntes) < IGUAL || saltos.has(cuando)) return;
    saltos.set(
      cuando,
      `${cuando}, ${paso()}: de ${deAntes.toFixed(1)} a ${ahora.toFixed(1)}, por ${cambiadas()}`,
    );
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
    readonly hacer: () => void | Promise<void>;
  }
  const tocar = (cuando: string, uno: HTMLElement): Cambio => ({
    cuando,
    hacer: () => {
      uno.click();
    },
  });
  /** Lo que traía escrito cada campo, que se queda con lo último que se probó aunque no valiera. */
  const escrito = new WeakMap<HTMLTextAreaElement, string>();
  /** Lo que se puede hacer ahora. Se vuelve a buscar cada vez, porque la lámina se dibuja otra vez. */
  const posibles = (deCada: number): readonly Cambio[] =>
    [
      visibles(
        '.banco-ajustes input:is([type="radio"]:not(:checked), [type="checkbox"])',
        HTMLInputElement,
      ).map((uno) => tocar(`al elegir «${uno.closest('label')?.textContent ?? ''}»`, uno)),
      visibles(':is(.banco-ajustes, .banco__dibujo) input[type="range"]', HTMLInputElement).flatMap((uno) =>
        [uno.min, uno.max].map((valor) => ({
          cuando: `al llevar «${uno.labels?.[0]?.textContent ?? uno.ariaLabel ?? ''}» a ${valor}`,
          hacer: () => {
            escribir(uno, valor);
          },
        })),
      ),
      visibles('.banco__dibujo select', HTMLSelectElement).flatMap((uno) =>
        [uno.options[0], uno.options[uno.options.length - 1]].flatMap((opcion) =>
          opcion === undefined || opcion.value === uno.value
            ? []
            : {
                cuando: `al poner «${opcion.text}» en «${uno.ariaLabel ?? ''}»`,
                hacer: () => {
                  escribir(uno, opcion.value);
                },
              },
        ),
      ),
      visibles('.banco-ajustes textarea', HTMLTextAreaElement).flatMap((uno) => {
        const suyo = escrito.get(uno) ?? uno.value;
        escrito.set(uno, suyo);
        // Lo mismo con un renglón de más o con la última letra repetida, que suelen valer, y algo que casi nunca vale.
        return [`${suyo}\n`, `${suyo.trim()}${suyo.trim().at(-1) ?? ''}`, '¿?'].map((valor) => ({
          cuando: `al escribir «${valor.trim()}»`,
          hacer: async () => {
            escribir(uno, valor);
            // Lo escrito llega al formulario en el dibujo siguiente. Antes se enviaría lo de siempre.
            await dibujada();
            uno.form?.requestSubmit();
          },
        }));
      }),
      visibles('.banco__acciones button', HTMLElement).map((uno) =>
        tocar(`al elegir «${uno.textContent}»`, uno),
      ),
      // Un número que se escribe en el dibujo trae puesto el que ya hay, y mandarlo así no cambia nada.
      visibles('.banco__dibujo form input[type="number"]', HTMLInputElement).flatMap((uno) =>
        [uno.min, uno.max].map((valor) => ({
          cuando: `al poner un ${valor} en el dibujo`,
          hacer: () => {
            escribir(uno, valor);
            uno.form?.requestSubmit();
          },
        })),
      ),
      delDibujo().map((uno) => tocar(`al tocar «${uno.textContent}» en el dibujo`, uno)),
    ].flatMap((deUnaClase) => repartidas(deUnaClase, deCada));

  boton('Prefiero mirar sin apostar')?.click();
  await dibujada();
  medir('al empezar a mirar');

  let cambios = 0;
  /** Hace una cosa y, si con ella cambia la historia, recorre la nueva y vuelve a la del libro. */
  const probar = async ({ cuando, hacer }: Cambio, pasos: number): Promise<boolean> => {
    await hacer();
    await dibujada();
    medir(cuando);
    if (boton('Borra lo último') === undefined) return false;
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
    return true;
  };

  await enLaTira(() => 0);
  /** Cómo sale cada botón del dibujo, para devolver a su sitio el que se ha movido. */
  const deSalida = delDibujo().map(({ outerHTML }) => outerHTML);
  // Casi todo se cambia antes de empezar. Con la historia a medias, o acabada, basta con mirar que tampoco empuja.
  for (const { parte, deCada, pasos } of [
    { parte: 0, deCada: 6, pasos: 10 },
    { parte: 0.5, deCada: 2, pasos: 0 },
    { parte: 1, deCada: 2, pasos: 0 },
  ]) {
    const situarse = (): Promise<void> => enLaTira((tira) => Math.round(Number(tira.max) * parte));
    await situarse();
    medir('al ir por la historia del libro');
    for (let cual = 0; ; cual += 1) {
      const una = posibles(deCada)[cual];
      if (una === undefined) break;
      if (await probar(una, pasos)) await situarse();
    }
  }

  // Hay botones que solo preparan lo que hará otro: un mando se mueve y no pasa nada hasta que se pulsa el reloj. Si
  // nada ha cambiado la historia, se mueve cada uno y se pulsa el último, con los demás como salieron.
  if (cambios === 0) {
    const soltar = async (): Promise<void> => {
      for (const [cual, antes] of deSalida.entries()) {
        // Con esos toques da la vuelta entera el que más posiciones tiene.
        for (let toques = 0; toques < 4 && delDibujo()[cual]?.outerHTML !== antes; toques += 1) {
          delDibujo()[cual]?.click();
          await dibujada();
        }
      }
    };
    for (const cual of repartidas([...deSalida.keys()].slice(0, -1), 6)) {
      await enLaTira(() => 0);
      await soltar();
      const [uno, ultimo] = [delDibujo()[cual], delDibujo().at(-1)];
      if (uno === undefined || ultimo === undefined) continue;
      const hacer = async (): Promise<void> => {
        uno.click();
        await dibujada();
        ultimo.click();
      };
      await probar({ cuando: `al tocar «${uno.textContent}» y después «${ultimo.textContent}»`, hacer }, 10);
    }
  }
  return { cambios, saltos: [...saltos.values()] };
}

/** Un teléfono, una página en la que todo va uno debajo de otro y otra en la que lo que se lee va al margen. */
const PAGINAS = [
  { cual: '320 px', ancho: 320, estilo: null },
  { cual: '768 px', ancho: 768, estilo: null },
  { cual: '1024 px', ancho: 1024, estilo: null },
  {
    // La página de un teléfono de 390 × 720 con la letra al doble. En ella cada relato tiene muy pocos renglones.
    cual: '390 px y la letra al doble',
    ancho: 390,
    estilo:
      ':root { --caja-alto: 510px; font-size: 200% } main { inline-size: 296px; padding: 0 !important }',
  },
];

/** Los del dibujo. Tocar una pieza solo cuenta qué es. */
const MANDOS = '.banco__dibujo :is(button, input, select):not([data-pieza])';

const { mirados, sinMirar, resumen } = repartirDibujos(dibujadas, process.env);
test(resumen, () => {
  expect(mirados.length + sinMirar.length).toBe(dibujadas.length);
});
for (const mesa of sinMirar) {
  test.skip(`${mesa}: esta vez no se mira`, () => undefined);
}

for (const mesa of mirados) {
  for (const { cual, ancho, estilo } of PAGINAS) {
    test(`${mesa}: al cambiar la historia no se mueve la página (${cual})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto(`${sitio?.url ?? ''}mesa/${mesa}`);
      if (estilo !== null) await page.addStyleTag({ content: estilo });
      let cambios = 0;
      const saltos: string[] = [];
      for (const figura of await page.locator('figure[data-mesa]').all()) {
        const escena = (await figura.getAttribute('data-escena')) ?? '';
        await figura.scrollIntoViewIfNeeded();
        await expect(figura.locator('estratos-banco')).toHaveAttribute('data-viva', '', { timeout: 60_000 });
        const medida = await figura.evaluate(tocarla);
        cambios += medida.cambios;
        saltos.push(...medida.saltos.map((salto) => `${escena}: ${salto}`));
      }
      expect(saltos).toEqual([]);
      // Si no se encuentra lo que hay para cambiar, esta prueba no estaría mirando nada.
      const mandos = page.locator(`[data-se-cambia], ${MANDOS}`);
      expect(cambios > 0, 'el lector cambia la historia').toBe((await mandos.count()) > 0);
    });
  }
}

test('al girar el teléfono con tu historia empezada, los ajustes siguen sin mover la página', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(`${sitio?.url ?? ''}mesa/ins-precision-reducida`);
  const figura = page.locator('figure[data-mesa]:has(.banco-ajustes)').first();
  await figura.scrollIntoViewIfNeeded();
  await expect(figura.locator('estratos-banco')).toHaveAttribute('data-viva', '', { timeout: 60_000 });
  const dibujo = figura.locator('.banco__dibujo');
  const formato = (nombre: string) => figura.getByRole('radio', { name: nombre, exact: true });
  await formato('binary16').click();
  const guardado = (await dibujo.boundingBox())?.height;
  await page.setViewportSize({ width: 390, height: 900 });
  await expect.poll(async () => (await dibujo.boundingBox())?.height).not.toBe(guardado);
  const altos = new Map<string, number | undefined>();
  for (const nombre of ['E5M2', 'binary16', 'E4M3', 'bfloat16']) {
    await formato(nombre).click();
    altos.set(nombre, (await figura.boundingBox())?.height);
  }
  expect(new Set(altos.values()).size, [...altos].join(' · ')).toBe(1);
});
