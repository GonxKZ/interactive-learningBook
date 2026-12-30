/** Lo que hacen en la página las pruebas de la hoja que vuela con capítulos de verdad. De usar y tirar. */

export interface Copia {
  readonly cual: number;
  readonly clase: string;
  readonly clip: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}
export interface Mirada {
  readonly copias: readonly Copia[];
  readonly distintas: readonly string[];
  readonly animadas: readonly string[];
}
declare global {
  interface Window {
    reloj: (escala: number) => void;
    tocarTodo: () => Promise<Record<string, number>>;
    comoEsta: () => readonly string[];
    levantarYMirar: (tecla: string) => Promise<Mirada>;
    ensenar: (cual: number) => Promise<void>;
    dejarCaer: () => Promise<void>;
    aqui: () => {
      readonly pagina: number;
      readonly hojas: number;
      readonly pliegos: number;
      readonly clips: readonly Copia[];
    };
    /** El calco del PR y el arreglado, para comparar los dos en la misma página. */
    calcos: Record<string, typeof import('#ui/armazon/calco.ts')>;
    mirarTodas: (cual: string) => {
      readonly paginas: number;
      readonly malas: number;
      readonly distintas: readonly string[];
    };
    comparar: (
      a: string,
      b: string,
    ) => Promise<{ readonly cuantos: number; readonly caja: readonly number[] }>;
  }
}

/** El reloj del libro, para pararlo con la hoja en el aire y para que caiga deprisa. */
export function conReloj(): void {
  const real = performance.now.bind(performance);
  let escala = 1;
  let desde = real();
  let base = desde;
  const ahora = (): number => base + (real() - desde) * escala;
  performance.now = ahora;
  const pintar = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) =>
    pintar(() => {
      f(ahora());
    });
  window.reloj = (otra) => {
    base = ahora();
    desde = real();
    escala = otra;
  };
}

export function enLaPagina(): void {
  const cuadro = (): Promise<unknown> => new Promise((listo) => requestAnimationFrame(listo));
  const espera = (ms: number): Promise<unknown> => new Promise((listo) => setTimeout(listo, ms));
  const libro = document.querySelector<HTMLElement>('[data-libro]')!;
  const paginas = document.querySelector<HTMLElement>('.hojas > .paginas')!;
  const mesa = document.querySelector<HTMLElement>('.hojas')!;
  const hojas = Number(getComputedStyle(libro).getPropertyValue('--hojas'));
  const ancho = paginas.clientWidth / hojas;

  const corredizos = (): HTMLElement[] =>
    [...paginas.querySelectorAll<HTMLElement>('*')].filter((uno) => {
      if (uno.scrollWidth <= uno.clientWidth + 1 && uno.scrollHeight <= uno.clientHeight + 1) return false;
      const { overflowX, overflowY } = getComputedStyle(uno);
      return /auto|scroll/u.test(`${overflowX} ${overflowY}`);
    });
  const quieta = async (): Promise<void> => {
    let [antes, veces] = [-1, 0];
    while (veces < 12) {
      veces = paginas.scrollWidth === antes ? veces + 1 : 0;
      antes = paginas.scrollWidth;
      await cuadro();
    }
  };

  window.tocarTodo = async () => {
    const cuenta: Record<string, number> = {};
    const suma = (que: string): void => {
      cuenta[que] = (cuenta[que] ?? 0) + 1;
    };
    const recorrer = async (): Promise<void> => {
      for (let x = 0; x < paginas.scrollWidth - 5; x += paginas.clientWidth) {
        paginas.scrollTo({ left: x, behavior: 'instant' });
        await espera(70);
      }
      paginas.scrollTo({ left: 0, behavior: 'instant' });
      await espera(200);
    };
    await recorrer();
    for (const uno of paginas.querySelectorAll('ed-predice, ed-mito')) {
      const opciones = uno.querySelectorAll<HTMLButtonElement>('button.ed-apuesta-opcion');
      const suya = opciones[opciones.length - 1];
      if (suya === undefined) continue;
      suya.click();
      suma('apuestas');
    }
    const grupos = new Map<string, HTMLInputElement[]>();
    for (const uno of paginas.querySelectorAll<HTMLInputElement>('input[type="radio"]'))
      grupos.set(uno.name, [...(grupos.get(uno.name) ?? []), uno]);
    for (const suyos of grupos.values()) {
      suyos.at(-1)?.click();
      suma('grupos de opciones');
    }
    for (const uno of paginas.querySelectorAll('select')) {
      uno.selectedIndex = uno.options.length - 1;
      uno.dispatchEvent(new Event('input', { bubbles: true }));
      uno.dispatchEvent(new Event('change', { bubbles: true }));
      suma('listas');
    }
    for (const uno of paginas.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
      uno.click();
      suma('casillas');
    }
    for (const uno of paginas.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
      const poner = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      poner?.call(uno, uno.max === '' ? '70' : uno.max);
      uno.dispatchEvent(new Event('input', { bubbles: true }));
      suma('barras');
    }
    for (const uno of paginas.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      'textarea, input[type="text"], input:not([type])',
    )) {
      if (uno.readOnly || uno.disabled) continue;
      const poner = Object.getOwnPropertyDescriptor(
        uno instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
        'value',
      )?.set;
      poner?.call(uno, `${uno.value}7`);
      uno.dispatchEvent(new Event('input', { bubbles: true }));
      suma('escritos');
    }
    [...paginas.querySelectorAll('details')].forEach((uno, i) => {
      if (i % 2 === 0) return;
      uno.open = true;
      suma('solapas abiertas');
    });
    await espera(800);
    await quieta();
    await recorrer();
    await quieta();
    for (const uno of corredizos()) {
      uno.scrollTo({
        left: 0.4 * (uno.scrollWidth - uno.clientWidth),
        top: 0.4 * (uno.scrollHeight - uno.clientHeight),
        behavior: 'instant',
      });
      suma('corridos');
    }
    await espera(300);
    await quieta();
    return cuenta;
  };

  window.comoEsta = () => {
    const todo: string[] = [];
    [
      ...paginas.querySelectorAll<HTMLElement>(
        'input, select, textarea, details, [aria-pressed], [data-corrido]',
      ),
    ].forEach((uno, i) => {
      const de = `${String(i)} ${uno.localName}.${uno.className}`;
      if (uno instanceof HTMLInputElement) todo.push(`${de} ${String(uno.checked)} ${uno.value}`);
      else if (uno instanceof HTMLSelectElement) todo.push(`${de} ${String(uno.selectedIndex)}`);
      else if (uno instanceof HTMLTextAreaElement) todo.push(`${de} ${uno.value}`);
      else if (uno instanceof HTMLDetailsElement) todo.push(`${de} ${String(uno.open)}`);
      else
        todo.push(
          `${de} ${uno.getAttribute('aria-pressed') ?? ''} ${String(uno.scrollLeft)} ${String(uno.scrollTop)}`,
        );
    });
    return todo;
  };

  window.aqui = () => {
    const { left, top, width, height } = mesa.getBoundingClientRect();
    const pagina = Math.round(paginas.scrollLeft / ancho) + 1;
    return {
      pagina,
      hojas,
      pliegos: Number(libro.dataset['pliegos']),
      clips: Array.from({ length: hojas }, (_, i) => ({
        cual: pagina + i,
        clase: 'posada',
        clip: { x: left + (i * width) / hojas, y: top, width: width / hojas, height },
      })),
    };
  };

  type Linea = readonly [texto: string, x: number, y: number, donde: string];
  const lineasDe = (raiz: Element, x: number, y: number): Linea[] => {
    const lineas: Linea[] = [];
    /** Las cajas que recortan a cada elemento, la suya y las de fuera. Lo que se ve está dentro de todas. */
    const recortes = new Map<Element, readonly (readonly DOMRect[])[]>();
    const recortesDe = (de: Element | null): readonly (readonly DOMRect[])[] => {
      if (de === null || de === raiz) return [];
      const suyo = recortes.get(de);
      if (suyo !== undefined) return suyo;
      const { overflowX, overflowY } = getComputedStyle(de);
      const recorta = overflowX !== 'visible' || overflowY !== 'visible';
      const fuera = recortesDe(de.parentElement);
      const sale = recorta ? [[...de.getClientRects()], ...fuera] : fuera;
      recortes.set(de, sale);
      return sale;
    };
    const textos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    const tramo = document.createRange();
    while (textos.nextNode() !== null) {
      const nodo = textos.currentNode;
      const padre = nodo.parentElement;
      const texto = nodo.textContent?.trim().replace(/\s+/gu, ' ') ?? '';
      if (texto === '' || padre === null || padre.closest('.katex-mathml, style, script') !== null) continue;
      if (!padre.checkVisibility({ visibilityProperty: true })) continue;
      const suyos = recortesDe(padre);
      tramo.selectNodeContents(nodo);
      for (const { left, top, width, height } of tramo.getClientRects()) {
        if (width <= 1 || height <= 1) continue;
        const [cx, cy] = [left + width / 2, top + height / 2];
        if (
          !suyos.every((cajas) =>
            cajas.some((r) => cx > r.left && cx < r.right && cy > r.top && cy < r.bottom),
          )
        )
          continue;
        const caja = padre.closest(
          '[data-caja], .banco, .ed-ejercicio, .tabla, .codigo, .salida, .ed-solapa',
        );
        lineas.push([
          texto.slice(0, 30),
          left - x,
          top - y,
          caja?.className.toString().split(' ')[0] ?? padre.localName,
        ]);
      }
    }
    return lineas;
  };
  const faltan = (unas: readonly Linea[], otras: readonly Linea[]): readonly Linea[] =>
    unas.filter(
      ([texto, x, y]) =>
        !otras.some(([otro, x2, y2]) => otro === texto && Math.abs(x - x2) < 2 && Math.abs(y - y2) < 2),
    );

  window.mirarTodas = (cual) => {
    const suyo = window.calcos[cual];
    if (suyo === undefined) throw new Error(`Falta el calco «${cual}»`);
    const bloques = suyo.medirBloques(paginas, ancho);
    const marco = paginas.getBoundingClientRect();
    const deCada = new Map<number, Linea[]>();
    for (const [texto, x, y, donde] of lineasDe(paginas, marco.left - paginas.scrollLeft, marco.top)) {
      const pagina = Math.floor(x / ancho) + 1;
      const lista = deCada.get(pagina) ?? [];
      lista.push([texto, x - (pagina - 1) * ancho, y, donde]);
      deCada.set(pagina, lista);
    }
    const total = Math.max(0, ...bloques.map(({ hasta }) => hasta));
    const distintas: string[] = [];
    let malas = 0;
    for (let pagina = 1; pagina <= total; pagina += 1) {
      const donde = document.createElement('div');
      donde.className = 'vuelo';
      mesa.append(donde);
      const cara = suyo.calcar(paginas, bloques, pagina, ancho, donde);
      const { left, top } = cara.getBoundingClientRect();
      const copia = cara.querySelector('.paginas');
      const suyas = copia === null ? [] : lineasDe(copia, left, top).filter(([, x]) => x >= 0 && x < ancho);
      const buenas = deCada.get(pagina) ?? [];
      const solas = [
        ['solo en la página', faltan(buenas, suyas)],
        ['solo en la copia', faltan(suyas, buenas)],
      ] as const;
      if (solas.some(([, lineas]) => lineas.length > 0)) malas += 1;
      for (const [de, lineas] of solas)
        for (const [texto, x, y, caja] of lineas.slice(0, 2))
          distintas.push(
            `pág. ${String(pagina)}, ${de} (${String(lineas.length)}), en ${caja}: «${texto}» ${x.toFixed(1)}, ${y.toFixed(1)}`,
          );
      donde.remove();
    }
    return { paginas: total, malas, distintas };
  };

  const reglas = document.createElement('style');
  reglas.textContent = `
    /* La curva del lomo, la cinta y la esquina que se coge son del libro, y no de la página que se copia. */
    :is(.lomo, .cinta, .agarre) { opacity: 0 !important; transition: none !important }
    html[data-mirar] :is(.vuelo, .vuelo .hoja, .vuelo .franja) { transform: none !important; clip-path: none !important; filter: none !important; opacity: 1 !important; inset-inline-start: 0 !important }
    html[data-mirar] .vuelo { pointer-events: none }
    html[data-mirar] .vuelo .cara { opacity: 0 !important; transform: none !important; inset-inline-start: 0 !important }
    html[data-mirar] .vuelo :is(.franja__luz, .sombra-de-hoja) { opacity: 0 !important }
    html[data-mirar] .vuelo .franja:not(:has([data-mirada])) { opacity: 0 !important }
    html[data-mirar] .vuelo:has(> [data-mirada]) .hoja { opacity: 0 !important }
    html[data-mirar] .vuelo .cara[data-mirada] { opacity: 1 !important; z-index: 9 }`;
  document.head.append(reglas);
  let caras: readonly HTMLElement[] = [];

  window.levantarYMirar = async (tecla) => {
    window.reloj(0);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: tecla, bubbles: true }));
    for (let i = 0; document.querySelector('.vuelo .hoja') === null; i += 1) {
      if (i > 300) throw new Error('No se ha levantado la hoja');
      await cuadro();
    }
    const vuelo = document.querySelector<HTMLElement>('.vuelo')!;
    const animadas = document.getAnimations().flatMap((una) => {
      const efecto = una.effect;
      const de = efecto instanceof KeyframeEffect ? efecto.target : null;
      if (de?.closest('.vuelo') == null || de.closest('.cara') === null) return [];
      return [`${de.localName}.${de.className.toString()} ${una.constructor.name}`];
    });
    document.documentElement.setAttribute('data-mirar', '');
    await cuadro();
    caras = ['.cara[data-quieta]', '.franja .cara[data-cara="anverso"]', '.franja .cara[data-cara="reverso"]']
      .flatMap((cual) => vuelo.querySelector<HTMLElement>(cual) ?? [])
      .filter((una) => una.querySelector('.paginas') !== null);
    const marco = paginas.getBoundingClientRect();
    const todas = lineasDe(paginas, marco.left - paginas.scrollLeft, marco.top);
    const distintas: string[] = [];
    const copias = caras.map((una): Copia => {
      const cual = Number(una.querySelector('.adorno b')?.textContent) - 1;
      const { left, top, width, height } = una.getBoundingClientRect();
      const suyas = lineasDe(una.querySelector('.paginas')!, left, top).filter(
        ([, x]) => x >= 0 && x < ancho,
      );
      const buenas = todas
        .filter(([, x]) => Math.floor(x / ancho) === cual - 1)
        .map(([texto, x, y, donde]): Linea => [texto, x - (cual - 1) * ancho, y, donde]);
      for (const [de, lineas] of [
        ['solo en la página', faltan(buenas, suyas)],
        ['solo en la copia', faltan(suyas, buenas)],
      ] as const)
        for (const [texto, x, y, donde] of lineas.slice(0, 6))
          distintas.push(
            `pág. ${String(cual)} (${una.dataset['quieta'] ?? una.dataset['cara'] ?? ''}, ${tecla}), ${de}, en ${donde}: «${texto}» ${x.toFixed(1)}, ${y.toFixed(1)}${lineas.length > 6 ? ` y ${String(lineas.length - 6)} más` : ''}`,
          );
      return {
        cual,
        clase: una.dataset['cara'] ?? 'quieta',
        clip: { x: left, y: top, width, height },
      };
    });
    return { copias, distintas, animadas: [...new Set(animadas)] };
  };
  window.ensenar = async (cual) => {
    caras.forEach((una, i) => una.toggleAttribute('data-mirada', i === cual));
    await cuadro();
    await cuadro();
  };
  window.dejarCaer = async () => {
    document.documentElement.removeAttribute('data-mirar');
    window.reloj(14);
    while (document.querySelector('.vuelo') !== null) await cuadro();
    window.reloj(1);
    await cuadro();
  };
}
