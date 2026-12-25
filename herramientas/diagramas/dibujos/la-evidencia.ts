/** De dónde sale lo que el libro enseña como resultado de un programa. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'la-evidencia',
  cuenta:
    'De dónde sale un resultado. Un programa y lo que se espera de él se ejecutan aparte, sin red y con límites. Lo que ocurre se guarda junto a la huella del programa. El capítulo enseña ese archivo. Si alguien cambia el programa y no lo vuelve a ejecutar, la huella no coincide y la comprobación lo dice.',
  ancho: 920,
  dibujar: (hoja) => {
    const programa = hoja.caja(
      { x: 40, y: 40, ancho: 232, alto: 112 },
      {
        titulo: 'Un programa',
        icono: 'terminal',
        texto: 'Corto y con una sola cosa que enseñar.',
        pie: 'copia.c',
      },
    );
    const espera = hoja.caja(
      { x: 40, y: 182, ancho: 232, alto: 132 },
      {
        ...{ titulo: 'Lo que se espera', icono: 'lista' },
        texto: 'Que escriba esto, que no compile, que muera por una señal…',
        pie: 'manifiesto.json',
      },
    );
    const aparte = hoja.caja(
      { x: 334, y: 92, ancho: 228, alto: 172 },
      {
        ...{ titulo: 'Se ejecuta aparte', icono: 'candado', tono: 'acento' },
        texto:
          'Sin red, sin ver tu carpeta personal y con el tiempo y la memoria limitados. Con los compiladores de verdad.',
        pie: 'pnpm ejemplos',
      },
    );
    const paso = hoja.caja(
      { x: 652, y: 92, ancho: 228, alto: 172 },
      {
        ...{ titulo: 'Lo que pasó', icono: 'caja' },
        texto:
          'La salida, las versiones, la máquina y la *huella* del programa: un número que cambia si cambia una letra.',
        pie: 'resultados.json',
      },
    );
    hoja.flecha([programa, 'derecha'], [aparte, 'izquierda', 0.25]);
    hoja.flecha([espera, 'derecha'], [aparte, 'izquierda', 0.75]);
    hoja.flecha([aparte, 'derecha'], [paso, 'izquierda'], { texto: 'si ocurre\nlo esperado' });
    const lector = hoja.caja(
      { x: 652, y: 344, ancho: 228, alto: 96 },
      {
        titulo: 'El capítulo',
        icono: 'libro',
        texto: 'Enseña ese archivo. Nadie copia una salida a mano.',
        tono: 'tinta',
      },
    );
    hoja.flecha([paso, 'abajo'], [lector, 'arriba']);
    const cambia = hoja.caja(
      { x: 40, y: 364, ancho: 580, alto: 76 },
      {
        icono: 'lupa',
        titulo: '¿Y si alguien cambia el programa y no lo ejecuta?',
        texto: 'La huella ya no coincide, y la comprobación se detiene ahí.',
        tono: 'fuera',
      },
    );
    hoja.flecha([paso, 'izquierda', 0.85], [cambia, 'arriba', (607 - 40) / 580], { rayas: true });
  },
};
export default diagrama;
