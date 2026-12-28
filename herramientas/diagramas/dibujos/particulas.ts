/** Una sola simulación, escrita de muchas maneras. Todas tienen que dar los mismos bits. */
import type { Diagrama } from '../diagrama.ts';

const PUNTOS: readonly (readonly [number, number])[] = [
  [0.12, 0.82],
  [0.3, 0.66],
  [0.22, 0.4],
  [0.46, 0.86],
  [0.55, 0.58],
  [0.4, 0.3],
  [0.68, 0.76],
  [0.84, 0.88],
  [0.78, 0.5],
  [0.62, 0.34],
  [0.9, 0.28],
  [0.1, 0.16],
  [0.34, 0.12],
  [0.56, 0.14],
  [0.76, 0.12],
  [0.92, 0.66],
];

const diagrama: Diagrama = {
  id: 'particulas',
  cuenta:
    'La simulación de partículas del libro. Un solo modelo, escrito en TypeScript para verlo por dentro, en C y C++ con once versiones cada vez más rápidas, y en CUDA para la tarjeta gráfica. Al comparar cómo queda cada partícula, todas tienen que dar la misma huella.',
  ancho: 920,
  dibujar: (hoja) => {
    const modelo = hoja.caja(
      { x: 40, y: 60, ancho: 230, alto: 310 },
      {
        titulo: 'Las reglas',
        texto: 'Se empujan si están cerca, caen y rebotan.',
        tono: 'acento',
        pie: 'componentes/particulas.md',
      },
    );
    const [x, y, lado] = [70, 150, 170];
    hoja.trazo({
      clase: 'rect',
      zona: { x, y, ancho: lado, alto: lado },
      radio: 2,
      relleno: 'elevado',
      borde: 'acento',
      grosor: 1.6,
    });
    for (const parte of [0.25, 0.5, 0.75])
      hoja.trazo({
        clase: 'camino',
        d: `M${x + lado * parte} ${y}v${lado}M${x} ${y + lado * parte}h${lado}`,
        relleno: null,
        borde: 'linea',
        grosor: 1,
      });
    PUNTOS.forEach(([px, py], i) => {
      const [cx, cy] = [x + 6 + px * (lado - 12), y + 6 + (1 - py) * (lado - 12)];
      const radio = i === 4 ? 6 : 4;
      hoja.trazo({
        clase: 'rect',
        zona: { x: cx - radio, y: cy - radio, ancho: 2 * radio, alto: 2 * radio },
        radio,
        relleno: i === 4 ? 'acento' : 'secundaria',
        borde: null,
        grosor: 0,
      });
    });
    const enPantalla = hoja.caja(
      { x: 340, y: 40, ancho: 290 },
      {
        titulo: 'En la página',
        icono: 'ojo',
        texto: 'Para pararla, coger una partícula y ver sus bytes.',
        pie: 'src/domain/particulas/',
      },
    );
    const enCpu = hoja.caja(
      { x: 340, y: enPantalla.y + enPantalla.alto + 22, ancho: 290 },
      {
        titulo: 'En el procesador',
        icono: 'chip',
        texto:
          'Once versiones, y cada una cambia una sola cosa: por celdas, un array por campo, dieciséis carriles, ocho hilos.',
        pie: 'ejemplos/particulas/cpu/',
      },
    );
    const enGpu = hoja.caja(
      { x: 340, y: enCpu.y + enCpu.alto + 22, ancho: 290 },
      {
        titulo: 'En la tarjeta gráfica',
        icono: 'red',
        texto: 'Un hilo de CUDA para cada partícula.',
        pie: 'ejemplos/particulas/gpu/',
      },
    );
    const alto = 152;
    const huella = hoja.caja(
      { x: 706, y: enCpu.y + (enCpu.alto - alto) / 2, ancho: 174, alto },
      {
        titulo: 'La misma huella',
        texto: 'Un número que resume cómo ha quedado cada bit.',
        pie: 'a9045e7c…',
        tono: 'tinta',
      },
    );
    const enAlto = (caja: typeof modelo, a: number): number => (a - caja.y) / caja.alto;
    for (const una of [enPantalla, enCpu, enGpu]) {
      const medio = una.y + una.alto / 2;
      const dentro = Math.min(modelo.y + modelo.alto - 24, Math.max(modelo.y + 24, medio));
      hoja.flecha([modelo, 'derecha', enAlto(modelo, dentro)], [una, 'izquierda']);
    }
    hoja.flecha([enPantalla, 'derecha'], [huella, 'izquierda', 0.2]);
    hoja.flecha([enCpu, 'derecha'], [huella, 'izquierda']);
    hoja.flecha([enGpu, 'derecha'], [huella, 'izquierda', 0.8]);
    hoja.texto(
      { x: 706, y: huella.y + huella.alto + 18, ancho: 174 },
      'Solo P0, que suma en otro orden, tiene la suya.',
      { tamano: 14, cara: 'cursiva', tinta: 'secundaria' },
    );
  },
};
export default diagrama;
