/**
 * La paleta: el libro abierto por su índice, encima de la página que se está leyendo. Es un `<dialog>`, así
 * que el navegador se encarga de tapar lo de debajo a los lectores de pantalla y de devolver el foco a donde
 * estaba.
 */
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';
import { ordenesDeCajones } from '#aplicacion/busqueda/ordenes.ts';
import type { Orden } from '#aplicacion/busqueda/ordenes.ts';
import type { Reciente } from '#aplicacion/busqueda/recientes.ts';
import estilos from './buscador.css?inline';
import { Hoja } from './hoja.ts';
import type { Dependencias } from './hoja.ts';
import { marcoDelIndice } from './marco.ts';
import { capasDeHojas, pasarHojas } from './pasar-hojas.ts';

export interface OpcionesDeLaPaleta extends Omit<Dependencias, 'alCerrar' | 'alEscribir'> {
  /** Lo que se puede pedir en la página, mirado cada vez que se abre. */
  readonly ordenes: () => readonly Orden[];
  readonly recientes: () => readonly Reciente[];
}

export interface PaletaAbierta {
  /** La abre, y con lo que ya se haya tecleado. Si está abierta, la cierra. */
  readonly alternar: (texto?: string) => void;
  readonly cerrar: () => void;
}

/** Las que corren al abrir el índice, que está al final del libro. */
const HOJAS_HASTA_EL_FINAL = 4;

export function montarPaleta(opciones: OpcionesDeLaPaleta): PaletaAbierta {
  const estilo = document.createElement('style');
  estilo.textContent = estilos;
  document.head.append(estilo);
  const dialogo = document.createElement('dialog');
  dialogo.className = 'buscador';
  dialogo.setAttribute('aria-label', 'Índice alfabético');
  dialogo.innerHTML = marcoDelIndice({ modo: 'paleta' });
  document.body.append(dialogo);

  const cerrar = (): void => {
    dialogo.close();
  };
  const hoja = new Hoja(dialogo, { ...opciones, alCerrar: cerrar });
  const hojas = capasDeHojas(dialogo);

  dialogo.addEventListener('click', ({ target }) => {
    if (target === dialogo) cerrar();
  });
  // Quien vuelve atrás desde lo que eligió quiere la página, no el buscador abierto.
  window.addEventListener('pagehide', cerrar);

  // En un teléfono el teclado tapa media ventana: la página mide lo que queda a la vista.
  const medir = (): void => {
    dialogo.style.setProperty(
      '--alto',
      `${Math.round(window.visualViewport?.height ?? window.innerHeight)}px`,
    );
  };
  window.visualViewport?.addEventListener('resize', medir);

  return {
    cerrar,
    alternar: (texto = '') => {
      if (dialogo.open) {
        cerrar();
        return;
      }
      medir();
      dialogo.showModal();
      hoja.empezar({
        ordenes: [...opciones.ordenes(), ...ordenesDeCajones()],
        recientes: opciones.recientes(),
        texto,
      });
      hoja.caja.focus();
      if (!prefiereMenosMovimiento()) pasarHojas(hojas, HOJAS_HASTA_EL_FINAL, 1);
    },
  };
}
