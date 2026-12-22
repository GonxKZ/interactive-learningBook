/**
 * El mismo procesador contado de la manera más tonta posible, unidad a unidad y sin compartir una línea
 * con el motor. Sirve para comprobar que los saltos del motor no se dejan nada por el camino.
 */
import type { Configuracion } from '../cronograma.ts';

/** Quién tiene el procesador en cada unidad: `P` y `C` el programa, abierto o cerrado; un número, un manejador. */
export function unidadAUnidad({ fuentes, seccion, ahorra }: Configuracion, hasta: number) {
  const pendiente = fuentes.map(() => false);
  const perdidas = fuentes.map(() => 0);
  const pila: { fuente: number; queda: number }[] = [];
  let avance = 0;
  let ocupado = { que: '', queda: 0, para: -1 };
  const cinta: string[] = [];
  const cerrado = () =>
    pila.length === 0 && seccion !== null && avance >= seccion.desde && avance < seccion.desde + seccion.dura;
  const elegir = () => {
    const tope =
      pila.length === 0 ? Infinity : (fuentes[pila[pila.length - 1]?.fuente ?? -1]?.prioridad ?? 0);
    let elegida = -1;
    for (let i = fuentes.length - 1; i >= 0; i--) {
      const prioridad = fuentes[i]?.prioridad ?? 0;
      if (pendiente[i] === true && prioridad < tope && prioridad <= (fuentes[elegida]?.prioridad ?? Infinity))
        elegida = i;
    }
    return elegida;
  };
  for (let t = 0; t < hasta; t++) {
    fuentes.forEach(({ primera, cada }, i) => {
      const toca = t === primera || (cada !== null && t > primera && (t - primera) % cada === 0);
      if (!toca) return;
      if (pendiente[i] === true) perdidas[i] = (perdidas[i] ?? 0) + 1;
      pendiente[i] = true;
    });
    if (ocupado.que !== '' && ocupado.queda === 0) {
      if (ocupado.que !== 'desapila') {
        // Solo se adelanta la que es más urgente. Con la misma prioridad entra la que ya se estaba atendiendo.
        const mejor = elegir();
        const masUrgente = (fuentes[mejor]?.prioridad ?? 0) < (fuentes[ocupado.para]?.prioridad ?? 0);
        const entra = ahorra && masUrgente ? mejor : ocupado.para;
        pendiente[entra] = false;
        pila.push({ fuente: entra, queda: fuentes[entra]?.dura ?? 0 });
      }
      ocupado = { que: '', queda: 0, para: -1 };
    }
    if (ocupado.que === '' && pila[pila.length - 1]?.queda === 0) {
      pila.pop();
      const otra = ahorra ? elegir() : -1;
      ocupado =
        otra === -1 ? { que: 'desapila', queda: 4, para: -1 } : { que: 'encadena', queda: 2, para: otra };
    }
    if (ocupado.que === '' && !cerrado() && elegir() !== -1)
      ocupado = { que: 'apila', queda: 4, para: elegir() };
    const cima = pila[pila.length - 1];
    if (ocupado.que !== '') {
      cinta.push(ocupado.que);
      ocupado.queda--;
    } else if (cima === undefined) {
      cinta.push(cerrado() ? 'C' : 'P');
      avance++;
    } else {
      cinta.push(String(cima.fuente));
      cima.queda--;
    }
  }
  return { cinta, perdidas };
}
