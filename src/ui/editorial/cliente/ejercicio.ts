/**
 * Lo que un ejercicio recuerda: la respuesta que escribe el lector, que se guarda mientras escribe, y si le
 * había salido, que dice él mismo después de leer la solución. Volver a pulsar el mismo botón lo borra.
 *
 * Las pistas y la solución no dependen de este módulo: son `<details>`, y la hoja de estilos las enseña de
 * una en una.
 */
import { loQueHizo } from '#aplicacion/progreso/ejercicio.ts';
import { progreso } from '#ui/armazon/progreso.ts';

type IdEjercicio = `ejercicio:${string}`;

const esEjercicio = (elemento: string): elemento is IdEjercicio => elemento.startsWith('ejercicio:');
/** Tiempo sin escribir a partir del cual se guarda. */
const PAUSA = 500;

class Ejercicio extends HTMLElement {
  #preparado = false;

  connectedCallback(): void {
    if (this.#preparado) return;
    this.#preparado = true;
    const elemento = this.querySelector<HTMLElement>('[data-elemento]')?.dataset['elemento'] ?? '';
    if (esEjercicio(elemento)) void this.#recordar(elemento);
  }

  async #recordar(elemento: IdEjercicio): Promise<void> {
    const { respuesta, resuelto } = loQueHizo(await progreso.todas(), elemento);
    this.#prepararRespuesta(elemento, respuesta);
    this.#prepararVeredicto(elemento, resuelto);
  }

  #prepararRespuesta(elemento: IdEjercicio, guardada: string): void {
    const caja = this.querySelector<HTMLTextAreaElement>('textarea[data-respuesta]');
    if (caja === null) return;
    caja.value = guardada;
    caja.disabled = false;
    let ultima = guardada;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const guardar = (): void => {
      clearTimeout(espera);
      const texto = caja.value;
      if (texto === ultima) return;
      ultima = texto;
      void (texto.trim() === ''
        ? progreso.quitar('nota', elemento)
        : progreso.guardar({ clase: 'nota', elemento, texto, cuando: Date.now() }));
    };
    caja.addEventListener('input', () => {
      clearTimeout(espera);
      espera = setTimeout(guardar, PAUSA);
    });
    caja.addEventListener('blur', guardar);
    // Cerrar la pestaña no quita el foco: lo último que se escribió se guarda al esconderse la página.
    document.addEventListener('visibilitychange', guardar);
  }

  #prepararVeredicto(elemento: IdEjercicio, guardado: boolean | null): void {
    const grupo = this.querySelector<HTMLFieldSetElement>('fieldset[data-veredicto]');
    const estado = this.querySelector('[data-estado]');
    if (grupo === null || estado === null) return;
    const botones = [...grupo.querySelectorAll<HTMLButtonElement>('button[data-resuelto]')];
    let resuelto = guardado;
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
  }
}

if (customElements.get('ed-ejercicio') === undefined) customElements.define('ed-ejercicio', Ejercicio);
