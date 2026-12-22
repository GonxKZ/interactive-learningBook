/**
 * Lo que se repite en cada página sin ser texto del capítulo: la cabecera, el número y, al pie, de dónde
 * sale lo que se cita en ella. Es para la vista. Quien oye la página ya tiene la fuente en cada llamada.
 */
interface Nota {
  readonly numero: string;
  readonly texto: string;
}

/** «(fuente 4: The BCPL Reference Manual, §3.1)», que lleva escondido cada llamada, sin el envoltorio. */
const DENTRO = /^\s*\(fuente \d+:\s*(.*)\)\s*$/su;

/** Las notas de cada página, en el orden en que se llaman. La misma obra dos veces va en una sola nota. */
export function repartirNotas(
  llamadas: Iterable<HTMLElement>,
  paginaDe: (elemento: HTMLElement) => number | null,
): ReadonlyMap<number, readonly Nota[]> {
  const reparto = new Map<number, Map<string, Set<string>>>();
  for (const llamada of llamadas) {
    const pagina = paginaDe(llamada);
    const numero = llamada.querySelector('sup')?.textContent.trim();
    const texto = DENTRO.exec(llamada.querySelector('.ed-oculto')?.textContent ?? '')?.[1];
    if (pagina === null || numero === undefined || texto === undefined) continue;
    const suyas = reparto.get(pagina) ?? new Map<string, Set<string>>();
    reparto.set(pagina, suyas);
    suyas.set(numero, (suyas.get(numero) ?? new Set()).add(texto));
  }
  return new Map(
    [...reparto].map(([pagina, notas]) => [
      pagina,
      [...notas].map(([numero, textos]) => ({ numero, texto: juntar([...textos]) })),
    ]),
  );
}

/** «Obra, §3.1» y «Obra, §4» en una: «Obra, §3.1; §4». */
export function juntar(textos: readonly string[]): string {
  const [primero = '', ...demas] = textos;
  const obra = primero.slice(0, primero.lastIndexOf(', ') + 2);
  return [
    primero,
    ...demas.map((texto) => (obra !== '' && texto.startsWith(obra) ? texto.slice(obra.length) : texto)),
  ].join('; ');
}

/** Un título demasiado largo se corta por una palabra y conserva el sitio exacto del final. */
export function acortar(texto: string, maximo: number): string {
  if (texto.length <= maximo) return texto;
  const corte = texto.lastIndexOf(', ');
  const sitio = corte > 0 && texto.length - corte < 40 ? texto.slice(corte) : '';
  const titulo = sitio === '' ? texto : texto.slice(0, corte);
  if (titulo.length <= maximo) return texto;
  const palabra = titulo.lastIndexOf(' ', maximo);
  return `${titulo.slice(0, palabra > maximo / 2 ? palabra : maximo).replace(/[\s,;:(]+$/u, '')}…${sitio}`;
}

const LARGOS = [Number.POSITIVE_INFINITY, 80, 56, 40, 28] as const;

/** Escribe las notas en el pie. Si no caben en su sitio, acorta los títulos hasta que quepan. */
export function escribirPie(adorno: HTMLElement, notas: readonly Nota[]): void {
  adorno.querySelector('.adorno__notas')?.remove();
  if (notas.length === 0) return;
  const lista = document.createElement('ol');
  lista.className = 'adorno__notas';
  adorno.append(lista);
  for (const largo of LARGOS) {
    lista.replaceChildren(
      ...notas.map(({ numero, texto }) => {
        const nota = document.createElement('li');
        const llamada = document.createElement('b');
        llamada.textContent = numero;
        nota.append(llamada, ` ${acortar(texto, largo)}`);
        return nota;
      }),
    );
    if (lista.scrollHeight <= lista.clientHeight + 1) return;
  }
  // Con la letra muy grande no caben ni así. Las obras están todas al final del capítulo.
  const resto = document.createElement('li');
  resto.textContent = '…';
  while (lista.children.length > 1 && lista.scrollHeight > lista.clientHeight + 1) {
    resto.remove();
    lista.lastElementChild?.remove();
    lista.append(resto);
  }
}
