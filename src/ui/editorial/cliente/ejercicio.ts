/**
 * Lo que un ejercicio recuerda: la respuesta que escribe el lector, que se guarda mientras escribe, y si le
 * había salido, que dice él mismo después de leer la solución. Volver a pulsar el mismo botón lo borra.
 *
 * Las pistas y la solución no dependen de este módulo: son `<details>`, y la hoja de estilos las enseña de
 * una en una.
 */
import { juntar, loQueHizo } from '#aplicacion/progreso/ejercicio.ts';
import type { LoHecho } from '#aplicacion/progreso/ejercicio.ts';
import { progreso } from '#ui/armazon/progreso.ts';

type IdEjercicio = `ejercicio:${string}`;

const SIN_LEER =
  'No se ha podido leer lo que escribiste otras veces. No se ha borrado: lo que escribas ahora se pondrá detrás.';

const esEjercicio = (elemento: string): elemento is IdEjercicio => elemento.startsWith('ejercicio:');

class Ejercicio extends HTMLElement {
  #preparado = false;

  connectedCallback(): void {
    if (this.#preparado) return;
    this.#preparado = true;
    const elemento = this.querySelector<HTMLElement>('[data-elemento]')?.dataset['elemento'] ?? '';
    if (esEjercicio(elemento)) void this.#recordar(elemento);
  }

  async #recordar(elemento: IdEjercicio): Promise<void> {
    const leer = async (): Promise<LoHecho> => loQueHizo(await progreso.todas(), elemento);
    const hecho = await leer();
    const ayuda = this.querySelector('.ed-respuesta-ayuda');
    if (ayuda !== null && !(await progreso.completo())) ayuda.textContent = SIN_LEER;
    const ponerRespuesta = this.#prepararRespuesta(elemento, hecho.respuesta);
    const ponerVeredicto = this.#prepararVeredicto(elemento, hecho.resuelto);

    // El capítulo puede estar abierto también en otra pestaña: al volver a esta se enseña lo último que hay.
    const releer = async (): Promise<void> => {
      const [conRespuesta, conVeredicto] = [ponerRespuesta(), ponerVeredicto()];
      const { respuesta, resuelto } = await leer();
      conRespuesta(respuesta);
      conVeredicto(resuelto);
    };
    addEventListener('focus', () => void releer());
    addEventListener('pageshow', ({ persisted }) => {
      if (persisted) void releer();
    });
  }

  /** Devuelve cómo cambiar la respuesta por otra más nueva: se pide antes de leerla y se da cuando llega. */
  #prepararRespuesta(elemento: IdEjercicio, guardada: string): () => (nueva: string) => void {
    const caja = this.querySelector<HTMLTextAreaElement>('textarea[data-respuesta]');
    if (caja === null) return () => () => undefined;
    const guardar = (): void => {
      const texto = caja.value;
      void (texto.trim() === ''
        ? progreso.quitar('nota', elemento)
        : progreso.guardar({ clase: 'nota', elemento, texto, cuando: Date.now() }));
    };
    caja.value = guardada;
    caja.disabled = false;
    caja.addEventListener('input', guardar);
    return () => {
      const antes = caja.value;
      return (nueva) => {
        if (caja.value === antes) {
          if (nueva !== antes) caja.value = nueva;
          return;
        }
        // Se ha tecleado mientras se leía: no se pierde ni lo uno ni lo otro.
        const juntas = juntar(nueva, caja.value);
        if (juntas === caja.value) return;
        caja.value = juntas;
        guardar();
      };
    };
  }

  /** Devuelve cómo cambiar el veredicto por otro más nuevo, igual que con la respuesta. */
  #prepararVeredicto(elemento: IdEjercicio, guardado: boolean | null): () => (nuevo: boolean | null) => void {
    const grupo = this.querySelector<HTMLFieldSetElement>('fieldset[data-veredicto]');
    const estado = this.querySelector('[data-estado]');
    if (grupo === null || estado === null) return () => () => undefined;
    const botones = [...grupo.querySelectorAll<HTMLButtonElement>('button[data-resuelto]')];
    let resuelto = guardado;
    /** Cuántas veces se ha pulsado: lo leído antes de la última ya es viejo. */
    let pulsaciones = 0;
    const pintar = (): void => {
      for (const boton of botones) {
        boton.setAttribute('aria-pressed', String(boton.dataset['resuelto'] === String(resuelto)));
      }
      estado.textContent = resuelto === null ? '' : resuelto ? 'Te salió' : 'Para repetir';
      if (resuelto === null) delete this.dataset['resuelto'];
      else this.dataset['resuelto'] = String(resuelto);
    };
    for (const boton of botones) {
      boton.addEventListener('click', () => {
        pulsaciones += 1;
        const elegido = boton.dataset['resuelto'] === 'true';
        resuelto = resuelto === elegido ? null : elegido;
        pintar();
        void (resuelto === null
          ? progreso.quitar('ejercicio', elemento)
          : progreso.guardar({ clase: 'ejercicio', elemento, resuelto, cuando: Date.now() }));
      });
    }
    grupo.disabled = false;
    pintar();
    return () => {
      const antes = pulsaciones;
      return (nuevo) => {
        if (pulsaciones !== antes) return;
        resuelto = nuevo;
        pintar();
      };
    };
  }
}

if (customElements.get('ed-ejercicio') === undefined) customElements.define('ed-ejercicio', Ejercicio);
