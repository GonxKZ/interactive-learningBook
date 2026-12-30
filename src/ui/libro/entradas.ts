/**
 * Los huecos de un caso: quien lee pone en ellos sus números, y el caso se cuenta con los que haya puesto.
 *
 * Se cuenta al dar a Intro, al tocar «Contar» y al salir de los huecos, porque con el dedo mucha gente toca fuera. El
 * teclado de números de algunos teléfonos no trae el signo menos: lo pone y lo quita el botón que hay al lado.
 */
import type { ConOtrosNumeros } from '#dominio/libro/recorrido.ts';
import type { Puestos } from '#dominio/montaje/contrato.ts';
import { alrededorDeLosNumeros, enteroLeido, numeroEscrito } from '#dominio/texto/numeros.ts';
import { reescribir } from '#ui/biblioteca/nodos.ts';

/** Lo que cambia en la página al contar un caso con otros números. */
export interface Escrito {
  /** Dice en lo que acaba la cuenta. Se llama cuando ya se ha visto que «Contar» está pulsado. */
  readonly titulo: (contado: ConOtrosNumeros) => void;
  /** Escribe los pasos. Se llama con el título ya pintado: son más de veinte, y colocarlos se nota en un teléfono. */
  readonly pasos: (contado: ConOtrosNumeros) => void;
}

/** Lo que se le pide a la lámina. */
export interface QuienCuenta {
  /** Cuenta un caso con otros números: primero se lee y después se ve ocurrir. Contesta que no si no ha llegado el dibujo. */
  readonly contarCon: (caso: string, con: Puestos, escrito: Escrito) => Promise<boolean>;
  /** Reparte otra vez en hojas lo que se está leyendo. */
  readonly medirLoLeido: () => void;
}

export interface Huecos {
  /** Pone el cursor en el primero de un caso, listo para escribir encima. */
  readonly enfocar: (caso: string) => void;
  /** Vuelve a los números del libro y los cuenta. Si ya estaban, no hace nada y contesta que no. */
  readonly volver: (caso: string) => boolean;
}

/** El número que hay en un hueco, o `null` si no es entero o se sale de sus límites. */
function leido({ value, dataset }: HTMLInputElement): number | null {
  const numero = enteroLeido(value);
  if (numero === null) return null;
  const { desde = '', hasta = '' } = dataset;
  return numero < BigInt(desde) || numero > BigInt(hasta) ? null : Number(numero);
}

function conElOtroSigno(escrito: string): string {
  const sinSigno = escrito.trim().replace(/^[−+-]/u, '');
  return /^\s*[−-]/u.test(escrito) ? sinSigno : `−${sinSigno}`;
}

/**
 * El título está en tres sitios: entero para quien lo escucha, en la lista de casos y, con los huecos en medio, encima de los
 * pasos. En ese solo se escribe lo que cambia, que suele ser lo que queda detrás del último hueco.
 */
function ponerTitulo(raiz: HTMLElement, relato: HTMLElement, titulo: string): void {
  const { casoDe = '' } = relato.dataset;
  const alrededor = [...relato.querySelectorAll('.huecos .alrededor')];
  const trozos = alrededorDeLosNumeros(titulo, alrededor.length - 1);
  for (const [donde, que = ''] of [
    [relato.querySelector('h3 output'), titulo] as const,
    [raiz.querySelector(`.casos [data-caso="${CSS.escape(casoDe)}"]`), titulo] as const,
    ...alrededor.map((uno, i) => [uno, trozos[i]] as const),
  ])
    if (donde !== null && donde.textContent !== que) reescribir(donde, que);
  relato.dataset['nombre'] = titulo;
}

/**
 * Los pasos de la cuenta, que con otros números pueden ser más o menos. Los que sobran se quedan en la lista sin ocupar
 * nada (`entradas.css`): quitar uno obliga al navegador a colocar otra vez el capítulo entero.
 */
function ponerPasos(relato: HTMLElement, pasos: ConOtrosNumeros['pasos']): void {
  const lista = relato.querySelector('ol');
  const molde = lista?.querySelector('li');
  if (lista === null || molde === null || molde === undefined) return;
  const faltan = Math.max(0, pasos.length - lista.childElementCount);
  lista.append(...Array.from({ length: faltan }, () => molde.cloneNode(true)));
  [...lista.children].forEach((sitio, i) => {
    const suyo = sitio.firstElementChild;
    const paso = pasos[i];
    sitio.toggleAttribute('data-sobra', paso === undefined);
    sitio.toggleAttribute('data-ultimo', i === pasos.length - 1);
    suyo?.toggleAttribute('data-paso', paso !== undefined);
    if (suyo === null || paso === undefined) return;
    reescribir(suyo, paso.texto);
    suyo.setAttribute('data-de', paso.pieza);
  });
}

const conElDedo = (): boolean => matchMedia('(pointer: coarse)').matches;
const enLista = new Intl.ListFormat('es');

function atenderUno(raiz: HTMLElement, lamina: QuienCuenta, relato: HTMLElement, huecos: HTMLFormElement) {
  const { casoDe: caso = '' } = relato.dataset;
  const aviso = huecos.querySelector('.aviso');
  const entradas = [...huecos.querySelectorAll('input')];

  const delLibro = entradas.map(({ defaultValue }) => Number(enteroLeido(defaultValue)));
  /** Los últimos con los que se ha contado. */
  let buenos = delLibro;
  const hanCambiado = (): boolean => entradas.some((hueco, i) => leido(hueco) !== buenos[i]);
  const avisar = (que: string): void => {
    if (aviso === null || aviso.textContent === que) return;
    huecos.toggleAttribute('data-avisa', que !== '');
    aviso.textContent = que;
    // El aviso les quita sitio a los pasos, y al irse se lo devuelve: puede que caigan en otras hojas.
    lamina.medirLoLeido();
  };
  const pulsado = (loEsta: boolean): void => {
    huecos.toggleAttribute('data-pulsado', loEsta);
  };

  /** Cuenta con lo que haya en los huecos. */
  const contar = (): void => {
    // Lo que no vale se dice y se quita, y ese hueco se queda con el número que tenía.
    const malas = entradas.filter((hueco) => leido(hueco) === null);
    for (const hueco of malas) {
      hueco.value = numeroEscrito(buenos[entradas.indexOf(hueco)] ?? 0);
      if (document.activeElement === hueco) hueco.select();
    }
    const limites = new Set(malas.map(({ dataset }) => dataset['aviso'] ?? ''));
    const seQuedan = enLista.format(malas.map(({ value }) => `el ${value}`));
    avisar(
      malas.length === 0
        ? ''
        : `${[...limites].join(' ')} ${malas.length === 1 ? 'Se queda' : 'Se quedan'} ${seQuedan}.`,
    );
    if (malas.length > 0 && !hanCambiado()) return;
    const numeros = entradas.map((hueco) => leido(hueco) ?? 0);
    const deAntes = buenos;
    buenos = numeros;
    pulsado(true);
    const con = Object.fromEntries(
      entradas.map(({ dataset }, i) => [dataset['entrada'] ?? '', numeros[i] ?? 0] as const),
    );
    const contado = lamina.contarCon(caso, con, {
      titulo: ({ titulo }) => {
        // Se escriben como en el libro, si nadie ha seguido escribiendo.
        entradas.forEach((hueco, i) => {
          const numero = numeros[i] ?? 0;
          if (leido(hueco) === numero) hueco.value = numeroEscrito(numero);
        });
        huecos.toggleAttribute(
          'data-cambiados',
          numeros.some((uno, i) => uno !== delLibro[i]),
        );
        ponerTitulo(raiz, relato, titulo);
      },
      pasos: ({ pasos }) => {
        ponerPasos(relato, pasos);
        pulsado(false);
      },
    });
    contado.then(
      (haLlegado) => {
        if (haLlegado) return;
        // Nunca había llegado, así que lo que se lee sigue siendo la cuenta del libro.
        buenos = delLibro;
        pulsado(false);
        avisar('No se ha podido contar, porque falta la conexión. Cuando vuelva, prueba otra vez.');
      },
      (error: unknown) => {
        buenos = deAntes;
        pulsado(false);
        avisar('Con esos números no se ha podido contar. Prueba con otros.');
        // El fallo es del dibujo, y tiene que verse en la consola.
        throw error;
      },
    );
  };
  const volver = (): boolean => {
    for (const hueco of entradas) hueco.value = hueco.defaultValue;
    const eranOtros = hanCambiado();
    if (eranOtros) contar();
    return eranOtros;
  };

  huecos.addEventListener('submit', (evento) => {
    evento.preventDefault();
    contar();
    // El teclado del teléfono tapa media página. Se quita, y se ve lo que pasa.
    if (conElDedo()) for (const hueco of entradas) hueco.blur();
  });
  huecos.addEventListener('focusout', ({ relatedTarget }) => {
    // Al cambiar de ventana el foco sigue siendo del hueco: quien escribe no ha terminado.
    const sigue = [relatedTarget, document.activeElement].some(
      (uno) => uno instanceof Node && huecos.contains(uno),
    );
    if (!sigue && hanCambiado()) contar();
  });
  huecos.addEventListener('input', () => {
    avisar('');
  });
  for (const signo of huecos.querySelectorAll('.signo')) {
    const hueco = signo.parentElement?.querySelector('input');
    // El foco no se mueve del hueco, y el teclado del teléfono sigue abierto para acabar de escribir.
    signo.addEventListener('mousedown', (evento) => {
      evento.preventDefault();
    });
    signo.addEventListener('click', () => {
      if (hueco === null || hueco === undefined) return;
      hueco.value = conElOtroSigno(hueco.value);
      if (document.activeElement !== hueco) contar();
    });
  }
  huecos.querySelector('.los-del-libro')?.addEventListener('click', volver);
  return {
    volver,
    enfocar: () => {
      // Con el dedo se abriría el teclado encima de la lámina antes de haberla visto.
      if (!conElDedo()) entradas[0]?.select();
    },
  };
}

export function atenderHuecos(raiz: HTMLElement, lamina: QuienCuenta): Huecos {
  const suyos = new Map(
    [...raiz.querySelectorAll<HTMLElement>('[data-caso-de]')].flatMap((relato) => {
      const huecos = relato.querySelector<HTMLFormElement>('form.huecos');
      return huecos === null
        ? []
        : [[relato.dataset['casoDe'], atenderUno(raiz, lamina, relato, huecos)] as const];
    }),
  );
  return {
    enfocar: (caso) => suyos.get(caso)?.enfocar(),
    volver: (caso) => suyos.get(caso)?.volver() ?? false,
  };
}
