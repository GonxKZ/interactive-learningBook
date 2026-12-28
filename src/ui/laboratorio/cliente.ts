/**
 * `<estratos-banco>`: pone en marcha una simulación que ya está dibujada en la página.
 *
 * Al construir se pinta el paso 0. Cuando está a punto de verse se piden el banco, el motor y el dibujo de esa
 * mesa, y React continúa sobre lo pintado sin cambiar nada de sitio. Lo que nadie llega a ver no se descarga.
 */
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import { esIdInstrumento, esIdMesa } from '#dominio/compartido/identificadores.ts';
import type { RespuestaDeEscena } from './Apuesta.tsx';

/** Lo que se adelanta la carga a que la simulación entre en la pantalla. */
const ANTES_DE_VERSE = '600px 0px';

const esIdMotor = (id: string): id is IdMotor => esIdInstrumento(id) || esIdMesa(id);

const esObjeto = (dato: unknown): dato is Readonly<Record<string, unknown>> =>
  typeof dato === 'object' && dato !== null;

const textosDe = (dato: unknown): readonly string[] =>
  Array.isArray(dato) ? dato.filter((uno): uno is string => typeof uno === 'string') : [];

/** Lo que la construcción ha dejado escrito junto al dibujo. */
export function leerDatos(texto: string): {
  readonly escenas: readonly string[];
  readonly respuestas: Readonly<Record<string, RespuestaDeEscena>>;
  readonly opciones: Readonly<Record<string, readonly (readonly string[])[]>>;
} {
  const dato: unknown = JSON.parse(texto);
  if (
    !esObjeto(dato) ||
    !Array.isArray(dato['escenas']) ||
    !esObjeto(dato['respuestas']) ||
    !esObjeto(dato['opciones'])
  ) {
    throw new TypeError('Los datos de la simulación no tienen la forma esperada');
  }
  const respuestas = Object.entries(dato['respuestas']).flatMap(([escena, valor]) => {
    if (!esObjeto(valor)) return [];
    const { opcion, explicacion } = valor;
    return typeof opcion === 'number' && typeof explicacion === 'string'
      ? [[escena, { opcion, explicacion }] as const]
      : [];
  });
  const opciones = Object.entries(dato['opciones']).map(
    ([escena, historias]) => [escena, Array.isArray(historias) ? historias.map(textosDe) : []] as const,
  );
  return {
    escenas: textosDe(dato['escenas']),
    respuestas: Object.fromEntries(respuestas),
    opciones: Object.fromEntries(opciones),
  };
}

async function arrancar(elemento: HTMLElement): Promise<void> {
  const isla = elemento.querySelector<HTMLElement>(':scope > [data-isla]');
  const datos = elemento.querySelector(':scope > script[data-datos]');
  const { mesa = '', escena = '', prefijo = '' } = elemento.dataset;
  if (isla === null || datos === null || !esIdMotor(mesa)) return;
  const [{ montar }, { cargarVista }] = await Promise.all([import('./montar.tsx'), import('./vistas.ts')]);
  const registrada = await cargarVista(mesa);
  if (registrada === null || !elemento.isConnected) return;
  montar(isla, { registrada, escena, ...leerDatos(datos.textContent) }, prefijo);
  elemento.dataset['viva'] = '';
}

/** Los fotogramas de cada escena van en un `<noscript>`: para quien tiene JavaScript son texto hasta que imprime. */
function sacarLosDelPapel(): void {
  for (const guardados of document.querySelectorAll('.banco-marco > noscript')) {
    const molde = document.createElement('template');
    molde.innerHTML = guardados.textContent;
    guardados.replaceWith(molde.content);
  }
}
if (typeof matchMedia !== 'undefined') {
  const papel = matchMedia('print');
  if (papel.matches) sacarLosDelPapel();
  papel.addEventListener('change', ({ matches }) => {
    if (matches) sacarLosDelPapel();
  });
  addEventListener('beforeprint', sacarLosDelPapel);
}

if (typeof customElements !== 'undefined' && customElements.get('estratos-banco') === undefined) {
  customElements.define(
    'estratos-banco',
    class extends HTMLElement {
      #vigia: IntersectionObserver | null = null;

      connectedCallback(): void {
        if (this.dataset['viva'] !== undefined || this.#vigia !== null) return;
        this.#vigia = new IntersectionObserver(
          (vistos) => {
            if (!vistos.some(({ isIntersecting }) => isIntersecting)) return;
            this.#vigia?.disconnect();
            arrancar(this).catch(reportError);
          },
          { rootMargin: ANTES_DE_VERSE },
        );
        this.#vigia.observe(this);
      }

      disconnectedCallback(): void {
        this.#vigia?.disconnect();
        this.#vigia = null;
      }
    },
  );
}
