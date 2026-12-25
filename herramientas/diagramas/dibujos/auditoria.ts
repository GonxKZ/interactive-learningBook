/** Una página con los defectos que la auditoría busca, y lo que hace para encontrarlos. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'auditoria',
  cuenta:
    'Cómo se buscan los defectos visuales. Una página de ejemplo con cinco: dos textos que se pisan, uno cortado, uno que casi no se ve, un botón demasiado pequeño para el dedo y una tabla que se sale por la derecha. La auditoría abre cada página en 27 condiciones, la recorre entera, la mide y deja un informe con la imagen de cada defecto.',
  ancho: 920,
  dibujar: (hoja) => {
    const [x, y, ancho, alto] = [40, 40, 330, 400];
    hoja.trazo({
      clase: 'rect',
      zona: { x, y: y + 3, ancho, alto },
      radio: 5,
      relleno: 'sombra',
      borde: null,
      grosor: 0,
      opacidad: 0.14,
    });
    hoja.trazo({
      clase: 'rect',
      zona: { x, y, ancho, alto },
      radio: 5,
      relleno: 'elevado',
      borde: 'firme',
      grosor: 1.3,
    });
    const barra = (
      desde: number,
      donde: number,
      largo: number,
      tinta: 'tinta' | 'firme' | 'linea',
      alto = 5,
    ): void => {
      hoja.trazo({
        clase: 'rect',
        zona: { x: desde, y: donde, ancho: largo, alto },
        radio: alto / 2,
        relleno: tinta,
        borde: null,
        grosor: 0,
        opacidad: tinta === 'firme' ? 0.6 : 1,
      });
    };
    const senal = (numero: number, zona: { x: number; y: number; ancho: number; alto: number }): void => {
      hoja.trazo({ clase: 'rect', zona, radio: 4, relleno: null, borde: 'v7', grosor: 2 });
      const centro = [zona.x + zona.ancho, zona.y] as const;
      hoja.trazo({
        clase: 'rect',
        zona: { x: centro[0] - 11, y: centro[1] - 11, ancho: 22, alto: 22 },
        radio: 11,
        relleno: 'v7',
        borde: 'elevado',
        grosor: 2,
      });
      hoja.trazo({
        clase: 'texto',
        x: centro[0],
        y: centro[1] + 4.6,
        tamano: 13,
        tinta: 'papel',
        ancla: 'middle',
        renglon: [{ texto: String(numero), cara: 'firme' }],
      });
    };
    // 1. Dos títulos que se pisan.
    barra(66, 74, 150, 'tinta', 10);
    barra(120, 80, 128, 'tinta', 10);
    senal(1, { x: 60, y: 66, ancho: 196, alto: 32 });
    for (const [i, largo] of [270, 262, 274, 180].entries()) barra(66, 122 + i * 13, largo, 'firme');
    // 2. Un recuadro que corta su texto.
    hoja.trazo({
      clase: 'rect',
      zona: { x: 66, y: 190, ancho: 126, alto: 34 },
      radio: 3,
      relleno: 'suave',
      borde: 'acento',
      grosor: 1.2,
    });
    barra(78, 200, 100, 'tinta');
    barra(78, 213, 114, 'tinta');
    hoja.trazo({
      clase: 'rect',
      zona: { x: 192.6, y: 211, ancho: 8, alto: 9 },
      radio: 0,
      relleno: 'elevado',
      borde: null,
      grosor: 0,
    });
    senal(2, { x: 60, y: 184, ancho: 138, alto: 46 });
    // 3. Letra que casi no se ve.
    barra(232, 200, 106, 'linea');
    barra(232, 213, 84, 'linea');
    senal(3, { x: 224, y: 184, ancho: 122, alto: 46 });
    for (const [i, largo] of [274, 250, 268].entries()) barra(66, 256 + i * 13, largo, 'firme');
    // 4. Un botón diminuto.
    hoja.trazo({
      clase: 'rect',
      zona: { x: 72, y: 318, ancho: 15, alto: 15 },
      radio: 3,
      relleno: 'acento',
      borde: null,
      grosor: 0,
    });
    barra(98, 323, 96, 'firme');
    senal(4, { x: 64, y: 310, ancho: 31, alto: 31 });
    // 5. Una tabla más ancha que la página.
    for (const fila of [0, 1, 2])
      for (const columna of [0, 1, 2, 3, 4])
        hoja.trazo({
          clase: 'rect',
          zona: { x: 66 + columna * 68, y: 362 + fila * 19, ancho: 68, alto: 19 },
          radio: 0,
          relleno: fila === 0 ? 'suave' : 'elevado',
          borde: 'firme',
          grosor: 1,
        });
    senal(5, { x: 368, y: 356, ancho: 44, alto: 70 });

    const nombres = [
      'Dos textos se pisan',
      'Un texto sale cortado',
      'Casi no se distingue del fondo',
      'Hay que acertar con el dedo en 15 píxeles',
      'La tabla se sale de la página',
    ];
    nombres.forEach((nombre, i) => {
      const suY = 44 + i * 33;
      hoja.trazo({
        clase: 'rect',
        zona: { x: 470, y: suY, ancho: 22, alto: 22 },
        radio: 11,
        relleno: 'v7',
        borde: null,
        grosor: 0,
      });
      hoja.trazo({
        clase: 'texto',
        x: 481,
        y: suY + 15.6,
        tamano: 13,
        tinta: 'papel',
        ancla: 'middle',
        renglon: [{ texto: String(i + 1), cara: 'firme' }],
      });
      hoja.texto({ x: 504, y: suY, ancho: 376 }, nombre, { tamano: 15.5 });
    });
    const [abre, mide] = hoja.fila({ x: 470, y: 232, ancho: 410, hueco: 26 }, [
      {
        titulo: 'La abre y la recorre',
        icono: 'mundo',
        texto: 'Ocho anchos, claro y oscuro, letra al doble, papel…',
      },
      { titulo: 'La mide', icono: 'lupa', texto: 'Dónde cae cada letra y qué hay detrás.' },
    ]);
    if (abre === undefined || mide === undefined) return;
    hoja.flecha([abre, 'derecha'], [mide, 'izquierda']);
    const informe = hoja.caja(
      { x: 470, y: abre.y + abre.alto + 34, ancho: 410 },
      {
        titulo: 'Un informe con fotos',
        icono: 'lista',
        texto: 'Cada defecto, con su recorte y en qué condiciones sale.',
        tono: 'tinta',
      },
    );
    hoja.flecha([mide, 'abajo'], [informe, 'arriba', (mide.x + mide.ancho / 2 - informe.x) / informe.ancho]);
  },
};
export default diagrama;
