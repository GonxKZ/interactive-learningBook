/** Qué es un hueco: usar algo antes de haberlo explicado. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'sin-huecos',
  cuenta:
    'Seis capítulos en fila, en el orden en que se leen. En el cuarto se explica qué es la TLB. Usarla en el segundo es un hueco y detiene la construcción. En el tercero se adelanta lo imprescindible en una frase, y vale para ese capítulo. En el quinto y en el sexto se usa sin más, porque ya está explicada.',
  ancho: 920,
  dibujar: (hoja) => {
    const X = (i: number): number => 40 + i * 142;
    const Y = 172;
    for (let i = 0; i < 6; i += 1) {
      const aqui = i === 3;
      hoja.trazo({
        ...{ clase: 'rect', zona: { x: X(i), y: Y, ancho: 130, alto: 58 }, radio: 5, grosor: 1.4 },
        relleno: aqui ? 'acento' : 'elevado',
        borde: aqui ? 'acento' : 'firme',
      });
      const renglon = [{ texto: `Capítulo ${i + 1}`, cara: 'firme' as const }];
      hoja.trazo({
        clase: 'texto',
        x: X(i) + 65,
        y: Y + 34,
        tamano: 16,
        tinta: aqui ? 'sobre' : 'tinta',
        ancla: 'middle',
        renglon,
      });
      if (i > 0)
        hoja.trazo({
          clase: 'camino',
          d: `M${X(i) - 12} ${Y + 29}h12`,
          relleno: null,
          borde: 'firme',
          grosor: 1.6,
        });
    }
    const pinza = (i: number, arriba: boolean, tinta: 'acento' | 'secundaria' | 'v7'): void => {
      const x = X(i) + 65;
      hoja.trazo({
        clase: 'camino',
        d: arriba ? `M${x} ${Y}v-22` : `M${x} ${Y + 58}v22`,
        relleno: null,
        borde: tinta,
        grosor: 2,
      });
    };
    pinza(1, true, 'v7');
    hoja.caja(
      { x: 40, y: 36, ancho: 286, alto: 114 },
      {
        titulo: 'Usa «TLB» sin más: un hueco',
        texto: 'Nadie ha dicho todavía qué es. La construcción se detiene y dice en qué línea.',
        tono: 'v7',
      },
    );
    pinza(3, true, 'acento');
    hoja.caja(
      { x: 400, y: 36, ancho: 286, alto: 114 },
      {
        titulo: 'Aquí se explica qué es',
        texto: 'Cada palabra tiene un solo capítulo que se encarga de ella.',
        tono: 'acento',
      },
    );
    pinza(2, false, 'secundaria');
    hoja.caja(
      { x: 182, y: 252, ancho: 342, alto: 100 },
      {
        titulo: 'La adelanta en una frase',
        texto: 'Dice lo imprescindible para seguir leyendo. Vale hasta que acaba ese capítulo.',
      },
    );
    pinza(4, false, 'secundaria');
    pinza(5, false, 'secundaria');
    hoja.caja(
      { x: 594, y: 252, ancho: 286, alto: 100 },
      {
        titulo: 'La usa: ya está explicada',
        texto: 'Y al tocar la palabra se abre su ficha, que lleva al capítulo 4.',
      },
    );
  },
};
export default diagrama;
