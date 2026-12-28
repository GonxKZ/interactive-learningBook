/** Las cinco clases de verdad y la línea con la que se dibuja cada una. */
import type { Diagrama } from '../diagrama.ts';

const FILAS: readonly { nombre: string; linea: string; cuando: string; ejemplo: string }[] = [
  {
    nombre: 'Norma',
    linea: 'continua y gruesa',
    cuando: 'Lo exige un documento',
    ejemplo: '«Desbordar un `int` no está definido»',
  },
  {
    nombre: 'Implementación',
    linea: 'continua y fina',
    cuando: 'Así lo hace este programa, en esta versión',
    ejemplo: '«glibc pide a `mmap` los bloques grandes»',
  },
  {
    nombre: 'ABI',
    linea: 'de trazo y punto',
    cuando: 'Lo acuerdan dos piezas para entenderse',
    ejemplo: '«El primer entero viaja en `rdi`»',
  },
  {
    nombre: 'Observación medida',
    linea: 'graduada, como una regla',
    cuando: 'Ocurrió aquí, al ejecutarlo',
    ejemplo: '«En nuestra máquina, 4,1 ns»',
  },
  {
    nombre: 'Ilustración',
    linea: 'discontinua',
    cuando: 'Es un modelo más sencillo que lo real',
    ejemplo: 'El dibujo de una caché de cuatro líneas',
  },
];

const diagrama: Diagrama = {
  id: 'cinco-lineas',
  cuenta: `Las cinco clases de verdad del libro, cada una con su tipo de línea. ${FILAS.map(
    ({ nombre, linea, cuando }) => `${nombre}, línea ${linea}: ${cuando.toLowerCase()}`,
  ).join('. ')}.`,
  ancho: 920,
  alto: 396,
  dibujar: (hoja) => {
    FILAS.forEach(({ nombre, linea, cuando, ejemplo }, i) => {
      const y = 40 + i * 66;
      const medio = y + 21;
      if (i > 0)
        hoja.trazo({ clase: 'camino', d: `M40 ${y - 12}H880`, relleno: null, borde: 'linea', grosor: 1 });
      const [desde, hasta] = [40, 176];
      const trazo = (grosor: number, rayas?: string): void => {
        hoja.trazo({
          ...{ clase: 'camino', d: `M${desde} ${medio}H${hasta}`, relleno: null, borde: 'acento', grosor },
          ...(rayas !== undefined && { rayas }),
        });
      };
      if (i === 0) trazo(5);
      if (i === 1) trazo(1.6);
      if (i === 2) trazo(2, '16 5 2 5');
      if (i === 3) {
        trazo(1.6);
        const marcas = Array.from(
          { length: 18 },
          (_, k) => `M${desde + k * 8} ${medio}v${k % 5 === 0 ? -11 : -6}`,
        ).join('');
        hoja.trazo({ clase: 'camino', d: marcas, relleno: null, borde: 'acento', grosor: 1.4 });
      }
      if (i === 4) trazo(2, '7 6');
      hoja.texto({ x: 208, y: y + 1, ancho: 200 }, nombre, { tamano: 17, cara: 'firme' });
      hoja.texto({ x: 208, y: y + 24, ancho: 200 }, `Línea ${linea}`, {
        tamano: 13.5,
        cara: 'cursiva',
        tinta: 'secundaria',
      });
      hoja.texto({ x: 420, y: y + 2, ancho: 450 }, cuando, { tamano: 15 });
      hoja.texto({ x: 420, y: y + 24, ancho: 450 }, ejemplo, {
        tamano: 14,
        cara: 'cursiva',
        tinta: 'secundaria',
      });
    });
  },
};
export default diagrama;
