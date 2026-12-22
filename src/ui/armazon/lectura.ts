/**
 * Lo que el libro recuerda de la lectura: la última página en la que se estuvo y los apartados leídos enteros.
 *
 * Al volver a un capítulo se abre por la portadilla, y de allí cuelga una cinta que lleva a esa página. La
 * página se guarda como va en la dirección (`p40-412`), que vale igual con otra letra o en otra pantalla.
 */
import { esNombreDeApartado } from '#aplicacion/direcciones.ts';
import { apartadosLeidos, retomar, seguirLeyendo, vistaDe } from '#aplicacion/lectura/leido.ts';
import type { Titulo, Tramo, Vista } from '#aplicacion/lectura/leido.ts';
import { leerSitio } from '#aplicacion/lectura/sitio.ts';
import type { Bloque } from './calco.ts';
import { progreso } from './progreso.ts';

/** Lo que hay que tener una hoja delante para que cuente como leída, en milisegundos. Hojear no es leer. */
const MIRADA = 3000;

const titulosDe = (bloques: readonly Bloque[]): readonly Titulo[] =>
  bloques.flatMap(({ elemento: { tagName, id } }, bloque) =>
    /^H[23]$/u.test(tagName) && id !== '' && esNombreDeApartado(id) ? [{ id, bloque }] : [],
  );

/** Se llama antes de abrir el libro, para no perderse la primera página. */
export function recordarLectura(libro: HTMLElement): void {
  const capitulo = document.body.dataset['capitulo'];
  if (capitulo === undefined) return;
  const cinta = libro.querySelector<HTMLAnchorElement>('[data-cinta]');

  /** Lo que lleva la dirección, o null antes de la primera página. */
  let sitio: string | null = null;
  let guardado: string | null = null;
  let bloques: readonly Bloque[] = [];
  let vista: Vista = { asoma: 0, empieza: 0, acaba: -1 };
  let tramo: Tramo | null = null;
  let mirada = false;
  let espera = 0;
  const leidos = new Set<string>();

  /** La cinta solo cuelga de la portadilla: en las demás páginas, se está leyendo. */
  function colgarCinta(): void {
    if (cinta === null) return;
    cinta.hidden = sitio !== '' || guardado === null;
    if (guardado !== null) cinta.setAttribute('href', `#${guardado}`);
  }

  function guardarSitio(nuevo: string): void {
    const bloque = leerSitio(nuevo)?.bloque;
    const texto = bloques.findIndex(({ elemento }) => !elemento.matches('.portadilla, .guion'));
    // La portadilla y el índice no son un sitio al que volver.
    if (bloque === undefined || bloque <= texto) return;
    guardado = nuevo;
    void progreso.guardar({
      clase: 'posicion',
      elemento: `capitulo:${capitulo ?? ''}`,
      apartado: nuevo,
      cuando: Date.now(),
    });
  }

  function mirar(): void {
    if (document.hidden) {
      document.addEventListener('visibilitychange', empezarAMirar, { once: true });
      return;
    }
    mirada = true;
    tramo = seguirLeyendo(tramo, vista);
    for (const id of apartadosLeidos(tramo, titulosDe(bloques), bloques.length)) {
      if (leidos.has(id)) continue;
      leidos.add(id);
      void progreso.guardar({
        clase: 'leido',
        elemento: `seccion:${capitulo ?? ''}#${id}`,
        cuando: Date.now(),
      });
    }
  }
  function empezarAMirar(): void {
    clearTimeout(espera);
    espera = window.setTimeout(mirar, MIRADA);
  }

  libro.addEventListener('libro:pagina-quieta', ({ detail }) => {
    const nuevo = location.hash.slice(1);
    ({ bloques } = detail);
    vista = vistaDe(bloques, detail.paginas);
    // Se ha vuelto a componer la misma página: la letra, la ventana o algo que se ha abierto.
    if (nuevo === sitio) return;
    if (!mirada) tramo = null;
    if (sitio !== null) guardarSitio(nuevo);
    sitio = nuevo;
    mirada = false;
    colgarCinta();
    empezarAMirar();
  });
  // Al seguir la cinta, el foco pasa al texto: ella desaparece con la portadilla.
  cinta?.addEventListener('click', () => {
    libro.querySelector<HTMLElement>('.paginas')?.focus({ preventScroll: true });
  });

  void progreso.todas().then((marcas) => {
    const suya = marcas.find(
      (marca) => marca.clase === 'posicion' && marca.elemento === `capitulo:${capitulo}`,
    );
    if (suya?.clase !== 'posicion') return;
    // Si ya se ha pasado alguna hoja, manda la de ahora.
    guardado ??= suya.apartado;
    if (suya.apartado === sitio && tramo === null) tramo = retomar(titulosDe(bloques), vista);
    colgarCinta();
  });
}
