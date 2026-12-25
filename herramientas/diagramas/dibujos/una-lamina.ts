/** Cómo se hace una lámina: de los mismos datos salen el grabado de la página y el volumen que se levanta. */
import { dibujarBloque, dibujarRaya } from '../bloques.ts';
import type { Mirada, Vestido } from '../bloques.ts';
import type { Diagrama } from '../diagrama.ts';
import type { Hoja } from '../hoja.ts';

const CHIPS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const LARGO = 134;
const ABIERTO = 5;

/** Un módulo de memoria: la placa, sus ocho chips y sus contactos. `alza` separa los chips de la placa. */
function modulo(
  hoja: Hoja,
  mirada: Mirada,
  alza: number,
  vestidos: { placa: Vestido; chip: Vestido; abierto: Vestido },
): void {
  dibujarBloque(hoja, { x: 0, y: 0, z: 0, largo: LARGO, fondo: 34, alto: 2.4 }, mirada, vestidos.placa);
  for (let x = 6; x < LARGO - 4; x += 5.4)
    dibujarRaya(
      hoja,
      [
        { x, y: 34, z: 2.4 },
        { x, y: 28.5, z: 2.4 },
      ],
      mirada,
      { borde: vestidos.placa.borde, grosor: 1.6 },
    );
  for (const chip of CHIPS) {
    const x = 5 + chip * 16;
    const suyo = chip === ABIERTO ? alza * 1.9 : alza;
    if (alza > 0)
      for (const [dx, dy] of [
        [0, 22],
        [11, 22],
        [11, 4],
      ] as const)
        dibujarRaya(
          hoja,
          [
            { x: x + dx, y: dy, z: 2.4 },
            { x: x + dx, y: dy, z: 2.4 + suyo },
          ],
          mirada,
          { borde: 'firme', grosor: 0.9, rayas: '2.5 3' },
        );
    dibujarBloque(
      hoja,
      { x, y: 4, z: 2.4 + suyo, largo: 11, fondo: 18, alto: 3.4 },
      mirada,
      chip === ABIERTO ? vestidos.abierto : vestidos.chip,
    );
    if (chip === ABIERTO && alza > 0) {
      const z = 2.4 + suyo + 3.4;
      for (const dx of [2.75, 5.5, 8.25])
        dibujarRaya(
          hoja,
          [
            { x: x + dx, y: 4, z },
            { x: x + dx, y: 22, z },
          ],
          mirada,
          { borde: 'sobre', grosor: 0.9 },
        );
      dibujarRaya(
        hoja,
        [
          { x, y: 13, z },
          { x: x + 11, y: 13, z },
        ],
        mirada,
        { borde: 'sobre', grosor: 0.9 },
      );
    }
  }
}

const diagrama: Diagrama = {
  id: 'una-lamina',
  cuenta:
    'Cómo se hace una lámina. Los datos dicen qué piezas hay, cuánto miden y dónde van. Al construir el libro salen impresas como un grabado de líneas: aquí, un módulo de memoria. Cuando alguien toca una pieza, el mismo dibujo se levanta del papel y se separa en placa, chips y bancos. Al tocar fuera de ella, vuelve al papel.',
  ancho: 920,
  dibujar: (hoja) => {
    const datos = hoja.caja(
      { x: 40, y: 40, ancho: 262, alto: 128 },
      {
        titulo: 'Los datos',
        icono: 'lista',
        texto: 'Qué piezas hay, cuánto miden, dónde van y qué se cuenta de cada una.',
        pie: 'montaje.ts',
        tono: 'acento',
      },
    );
    const papel = hoja.caja(
      { x: 382, y: 40, ancho: 498, alto: 200 },
      { titulo: 'En la página, un grabado', lienzo: true },
    );
    const alto = hoja.caja(
      { x: 382, y: 306, ancho: 498, alto: 216 },
      { titulo: 'Al tocarlo, sale del papel', lienzo: true },
    );
    const altura = (datos.y + datos.alto / 2 - papel.y) / papel.alto;
    hoja.flecha([datos, 'derecha'], [papel, 'izquierda', altura], { texto: 'al\nconstruir' });
    hoja.flecha([datos, 'abajo', 0.1], [alto, 'izquierda'], {
      texto: 'en el navegador, y solo\ncuando alguien lo toca',
    });
    hoja.flecha([papel, 'abajo', 0.32], [alto, 'arriba', 0.32], { texto: 'lo tocas' });
    hoja.flecha([alto, 'arriba', 0.62], [papel, 'abajo', 0.62], { texto: 'tocas fuera' });

    const linea: Vestido = {
      encima: 'elevado',
      frente: 'elevado',
      lado: 'elevado',
      borde: 'tinta',
      grosor: 1,
    };
    modulo(hoja, { x: 478, y: 96, escala: 2.36 }, 0, { placa: linea, chip: linea, abierto: linea });
    modulo(hoja, { x: 470, y: 396, escala: 2.0 }, 14, {
      placa: { encima: 'v1suave', frente: 'v1', lado: 'v1', borde: 'v1' },
      chip: { encima: 'hundido', frente: 'firme', lado: 'firme', borde: 'secundaria' },
      abierto: { encima: 'acento', frente: 'acento', lado: 'acento', borde: 'papel' },
    });
    const letrero = (texto: string, x: number, y: number, hasta: readonly [number, number]): void => {
      hoja.texto({ x, y, ancho: 200 }, texto, { tamano: 14, cara: 'cursiva' });
      hoja.trazo({
        clase: 'camino',
        d: `M${x - 6} ${y + 10}L${hasta[0]} ${hasta[1]}`,
        relleno: null,
        borde: 'secundaria',
        grosor: 1,
      });
    };
    letrero('un chip, con sus bancos', 698, 352, [642, 391]);
    letrero('la placa', 776, 462, [724, 476]);
    hoja.texto(
      { x: 40, y: 440, ancho: 290 },
      'Los dos dibujos salen de los mismos datos y se miran desde el mismo sitio. Por eso, al levantarse, nada da un salto.',
      { tamano: 14, cara: 'cursiva', tinta: 'secundaria' },
    );
  },
};
export default diagrama;
