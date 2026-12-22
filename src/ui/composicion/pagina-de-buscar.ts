/** La página `/buscar/`: el índice del libro, con lo que se busca en la dirección para poder enlazarlo. */
import { Hoja } from '#ui/buscador/hoja.ts';
import { ordenesDeCajones } from '#aplicacion/busqueda/ordenes.ts';
import { apuntar, comunes, irA, pedir, recientes } from './buscador.ts';

const raiz = document.querySelector<HTMLElement>('.pliego');
const PARAMETRO = 'q';

const escrito = (): string => new URLSearchParams(location.search).get(PARAMETRO) ?? '';

if (raiz !== null) {
  const hoja = new Hoja(raiz, {
    ...comunes,
    alPedir: pedir,
    alElegir: (hallazgo, aparte) => {
      apuntar(hallazgo);
      irA(hallazgo, aparte);
    },
    alEscribir: (texto) => {
      // Sin apuntar cada letra en el historial: al volver atrás se sale de la búsqueda.
      if (texto !== escrito()) {
        const direccion = new URL(location.href);
        if (texto === '') direccion.searchParams.delete(PARAMETRO);
        else direccion.searchParams.set(PARAMETRO, texto);
        history.replaceState(history.state, '', direccion);
      }
    },
  });
  // Aquí solo se puede pedir dónde buscar: no hay ninguna página debajo.
  hoja.empezar({ ordenes: ordenesDeCajones(), recientes: recientes(), texto: escrito() });
  hoja.caja.focus({ preventScroll: true });
}
