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

/*
 * El almacén de progreso escribe en diferido: si la página se cierra justo después de una tecla, lo último
 * no llega. Lo que falte por confirmar se deja aquí, que se escribe en el acto, y se recoge al volver.
 */
const claveDeBorrador = (elemento: IdEjercicio): string => `estratos:borrador:${elemento}`;
function dejarBorrador(elemento: IdEjercicio, texto: string): void {
  try {
    localStorage.setItem(claveDeBorrador(elemento), texto);
  } catch {
    // Un navegador que no deja guardar nada: se queda lo que haya llegado al almacén.
  }
}
function recogerBorrador(elemento: IdEjercicio): string | null {
  try {
    const texto = localStorage.getItem(claveDeBorrador(elemento));
    localStorage.removeItem(claveDeBorrador(elemento));
    return texto;
  } catch {
    return null;
  }
}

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
    // Lo que se quedó a medias al salir de la página es más reciente que lo guardado.
    const borrador = recogerBorrador(elemento);
    caja.value = borrador ?? guardada;
    caja.disabled = false;
    let porConfirmar = 0;
    const guardar = async (): Promise<void> => {
      porConfirmar += 1;
      const texto = caja.value;
      await (texto.trim() === ''
        ? progreso.quitar('nota', elemento)
        : progreso.guardar({ clase: 'nota', elemento, texto, cuando: Date.now() }));
      porConfirmar -= 1;
    };
    if (borrador !== null) void guardar();
    caja.addEventListener('input', () => {
      void guardar();
    });
    addEventListener('pagehide', () => {
      if (porConfirmar > 0) dejarBorrador(elemento, caja.value);
    });
    // Al volver atrás, el navegador puede devolver la página tal como estaba, sin volver a cargarla.
    addEventListener('pageshow', ({ persisted }) => {
      if (persisted && recogerBorrador(elemento) !== null) void guardar();
    });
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
