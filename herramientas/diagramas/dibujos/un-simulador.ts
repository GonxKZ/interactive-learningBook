/** Cómo funciona un simulador por dentro: una acción, un motor, un estado nuevo y un dibujo. Y la historia que queda. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'un-simulador',
  cuenta:
    'Un simulador por dentro. Alguien elige una acción, o la elige el piloto automático. El motor la aplica al estado y da un estado nuevo y lo que ha pasado. El dibujo enseña ese estado. Todos los estados quedan en una historia por la que se avanza y se retrocede; actuar desde un paso anterior cambia lo que viene después.',
  ancho: 920,
  alto: 520,
  dibujar: (hoja) => {
    const [accion, motor, estado, dibujo] = hoja.fila({ x: 40, y: 40, ancho: 840, hueco: 48 }, [
      {
        titulo: 'Una acción',
        icono: 'dedo',
        texto: 'La eliges tú, o la siguiente la pone el piloto automático.',
      },
      {
        titulo: 'El motor',
        icono: 'chip',
        texto: 'Dice qué pasa. Con lo mismo, siempre da lo mismo.',
        tono: 'acento',
      },
      {
        titulo: 'El estado',
        icono: 'capas',
        texto: 'Cómo queda la máquina, y una frase que cuenta qué ha pasado.',
      },
      { titulo: 'El dibujo', icono: 'ojo', texto: 'Enseña ese estado. No sabe nada más.', tono: 'tinta' },
    ]);
    if (accion === undefined || motor === undefined || estado === undefined || dibujo === undefined) return;
    hoja.flecha([accion, 'derecha'], [motor, 'izquierda']);
    hoja.flecha([motor, 'derecha'], [estado, 'izquierda']);
    hoja.flecha([estado, 'derecha'], [dibujo, 'izquierda']);
    hoja.flecha([estado, 'abajo', 0.25], [motor, 'abajo', 0.75], {
      texto: 'y desde ahí, la siguiente',
      lado: 'abajo',
    });

    const suelo = accion.y + accion.alto;
    const y = suelo + 92;
    hoja.marco({ x: 40, y, ancho: 840, alto: 216 }, 'La historia: todos los estados por los que ha pasado');
    const paso = (x: number, alto: number, numero: number, clase: 'visto' | 'aqui' | 'futuro'): void => {
      hoja.trazo({
        ...{ clase: 'rect', zona: { x: x - 17, y: alto - 17, ancho: 34, alto: 34 }, radio: 17, grosor: 1.6 },
        relleno: clase === 'aqui' ? 'acento' : 'elevado',
        borde: clase === 'futuro' ? 'firme' : 'acento',
        ...(clase === 'futuro' && { rayas: '4 3', opacidad: 0.6 }),
      });
      const renglon = [{ texto: String(numero), cara: 'firme' as const }];
      hoja.trazo({
        clase: 'texto',
        x,
        y: alto + 5.2,
        tamano: 15,
        tinta: clase === 'aqui' ? 'sobre' : clase === 'futuro' ? 'secundaria' : 'tinta',
        ancla: 'middle',
        renglon,
      });
    };
    const alto = y + 84;
    const enX = (i: number): number => 100 + i * 88;
    hoja.trazo({
      clase: 'camino',
      d: `M${enX(0) + 17} ${alto}H${enX(3) - 17}`,
      relleno: null,
      borde: 'acento',
      grosor: 2,
    });
    hoja.trazo({
      clase: 'camino',
      d: `M${enX(3) + 17} ${alto}H${enX(6) - 17}`,
      relleno: null,
      borde: 'firme',
      grosor: 1.6,
      rayas: '4 3',
    });
    const abajo = alto + 74;
    hoja.trazo({
      clase: 'camino',
      d: `M${enX(3)} ${alto + 17}V${abajo - 10}Q${enX(3)} ${abajo} ${enX(3) + 10} ${abajo}H${enX(4) - 17}`,
      relleno: null,
      borde: 'acento',
      grosor: 2,
    });
    hoja.trazo({
      clase: 'camino',
      d: `M${enX(4) + 17} ${abajo}H${enX(5) - 17}`,
      relleno: null,
      borde: 'acento',
      grosor: 2,
    });
    for (const i of [0, 1, 2]) paso(enX(i), alto, i, 'visto');
    paso(enX(3), alto, 3, 'aqui');
    for (const i of [4, 5, 6]) paso(enX(i), alto, i, 'futuro');
    paso(enX(4), abajo, 4, 'visto');
    paso(enX(5), abajo, 5, 'visto');
    hoja.texto({ x: 672, y: alto - 19, ancho: 200 }, 'Atrás y adelante, paso a paso.', {
      tamano: 14,
      cara: 'cursiva',
    });
    hoja.texto(
      { x: 584, y: abajo - 28, ancho: 288 },
      'Si vuelves al 3 y haces otra cosa, la historia sigue por ahí. Siempre puedes volver a la del libro.',
      { tamano: 14, cara: 'cursiva' },
    );
  },
};
export default diagrama;
