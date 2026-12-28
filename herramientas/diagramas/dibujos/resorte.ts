/** Qué pasa al cambiar de idea a mitad de un movimiento, con una curva fija y con un resorte. */
import { crearResorte, evaluar } from '#dominio/fisica/resorte.ts';
import type { Diagrama } from '../diagrama.ts';
import type { Tinta } from '../tema.ts';

/** El movimiento va de 0 a 1 y a los 170 ms se le pide que vuelva a 0,25. */
const [CAMBIO, NUEVO, FINAL] = [0.17, 0.25, 0.75];
const RESORTE = crearResorte(0.38);
const [IDA, VUELTA] = [0.25, 0.34];

/** Una curva que arranca y frena siempre igual, de parado a parado. */
const curva = (parte: number): number => {
  const t = Math.min(1, Math.max(0, parte));
  return t * t * (3 - 2 * t);
};
function conCurva(t: number): number {
  if (t <= CAMBIO) return curva(t / IDA);
  const alCambiar = curva(CAMBIO / IDA);
  return alCambiar + (NUEVO - alCambiar) * curva((t - CAMBIO) / VUELTA);
}
function conResorte(t: number): number {
  const antes = evaluar(RESORTE, { distancia: -1, velocidad: 0 }, Math.min(t, CAMBIO));
  if (t <= CAMBIO) return 1 + antes.distancia;
  const ahora = evaluar(
    RESORTE,
    { distancia: 1 + antes.distancia - NUEVO, velocidad: antes.velocidad },
    t - CAMBIO,
  );
  return NUEVO + ahora.distancia;
}

const diagrama: Diagrama = {
  id: 'resorte',
  cuenta:
    'Dos gráficas de un mismo gesto: algo se mueve y, a mitad de camino, se le pide que vuelva. Con una curva fija frena en seco en ese instante, y se nota un tirón. Con un resorte sigue un momento con la velocidad que llevaba, da la vuelta y llega sin ningún salto.',
  ancho: 920,
  dibujar: (hoja) => {
    const grafica = (
      x: number,
      titulo: string,
      texto: string,
      donde: (t: number) => number,
      tinta: Tinta,
    ): void => {
      hoja.caja({ x, y: 40, ancho: 404, alto: 330 }, { titulo, texto, lienzo: true });
      const [izquierda, abajo, ancho, alto] = [x + 30, 330, 344, 186];
      const en = (t: number): readonly [number, number] => [
        izquierda + (t / FINAL) * ancho,
        abajo - donde(t) * alto,
      ];
      hoja.trazo({
        clase: 'camino',
        d: `M${izquierda} ${abajo - alto - 6}V${abajo}H${izquierda + ancho}`,
        relleno: null,
        borde: 'firme',
        grosor: 1.3,
      });
      const [cambioX, cambioY] = en(CAMBIO);
      hoja.trazo({
        clase: 'camino',
        d: `M${cambioX} ${abajo}V${abajo - alto - 6}`,
        relleno: null,
        borde: 'firme',
        grosor: 1,
        rayas: '4 4',
      });
      const puntos = Array.from({ length: 121 }, (_, i) =>
        en((i / 120) * FINAL)
          .map((numero) => numero.toFixed(1))
          .join(' '),
      );
      hoja.trazo({ clase: 'camino', d: `M${puntos.join('L')}`, relleno: null, borde: tinta, grosor: 3 });
      hoja.trazo({
        clase: 'rect',
        zona: { x: cambioX - 5.5, y: cambioY - 5.5, ancho: 11, alto: 11 },
        radio: 5.5,
        relleno: 'papel',
        borde: tinta,
        grosor: 2.4,
      });
      hoja.texto({ x: cambioX + 10, y: abajo - alto - 8, ancho: 200 }, 'aquí cambia de idea', {
        tamano: 14,
        cara: 'cursiva',
      });
      hoja.texto({ x: izquierda - 6, y: abajo - alto - 28, ancho: 120 }, 'dónde está', {
        tamano: 13.5,
        cara: 'cursiva',
        tinta: 'secundaria',
      });
      hoja.texto({ x: izquierda + ancho, y: abajo + 8, ancho: 100 }, 'tiempo', {
        tamano: 13.5,
        cara: 'cursiva',
        ancla: 'end',
        tinta: 'secundaria',
      });
    };
    grafica(
      40,
      'Con una curva fija',
      'Frena en seco y vuelve a arrancar: se nota un tirón.',
      conCurva,
      'secundaria',
    );
    grafica(
      476,
      'Con un resorte',
      'Sigue con la velocidad que llevaba, da la vuelta y llega.',
      conResorte,
      'acento',
    );
  },
};
export default diagrama;
