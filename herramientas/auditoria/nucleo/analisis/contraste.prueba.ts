import { describe, expect, it } from 'vitest';
import { caja, elemento, instantanea, trozo } from '../_pruebas/fabrica.ts';
import type { MedidaDeContraste } from '../pixeles.ts';
import { contrastes } from './contraste.ts';

const medida = (
  indice: number,
  contraste: number,
  parcial: Partial<MedidaDeContraste> = {},
): MedidaDeContraste => ({
  indice,
  pixeles: 120,
  contraste,
  mediana: contraste,
  texto: { r: 0x77, g: 0x77, b: 0x77 },
  fondo: { r: 255, g: 255, b: 255 },
  medido: false,
  ...parcial,
});

const elementos = [elemento('p.nota'), elemento('h2'), elemento('button')];

describe('contraste', () => {
  it('texto normal por debajo de 4,5:1, con los colores del peor píxel', () => {
    const foto = instantanea({
      elementos,
      textos: [trozo(0, caja(0, 0, 100, 12), { texto: 'Nota', tamano: 13 })],
    });
    expect(
      contrastes(foto, [medida(0, 4.478)], new Set()).map(({ clase, mensaje }) => [clase, mensaje]),
    ).toEqual([['contraste', '«Nota» tiene un contraste de 4,48:1 (mínimo 4,5:1): #777777 sobre #ffffff']]);
  });

  it('al texto grande le basta 3:1', () => {
    const textos = [
      trozo(0, caja(0, 0, 100, 30), { tamano: 24 }),
      trozo(1, caja(0, 40, 100, 20), { tamano: 18.7, negrita: true }),
      trozo(1, caja(0, 70, 100, 20), { tamano: 18.7, negrita: false }),
    ];
    const defectos = contrastes(
      instantanea({ elementos, textos }),
      [medida(0, 3.1), medida(1, 3.1), medida(2, 3.1)],
      new Set(),
    );
    expect(defectos.map(({ mensaje }) => mensaje)).toEqual([
      '«texto 1» tiene un contraste de 3,1:1 (mínimo 4,5:1): #777777 sobre #ffffff',
    ]);
  });

  it('dice cuándo el color se ha medido en los píxeles', () => {
    const foto = instantanea({ elementos, textos: [trozo(0, caja(0, 0, 100, 12))] });
    const [defecto] = contrastes(foto, [medida(0, 2, { medido: true })], new Set());
    expect(defecto?.mensaje).toMatch(/, medido en los píxeles: el color declarado no es el que se ve$/u);
  });

  it('un elemento con varias líneas da un solo defecto, el de la peor', () => {
    const textos = [trozo(0, caja(0, 0, 100, 12)), trozo(0, caja(0, 20, 100, 12))];
    const defectos = contrastes(
      instantanea({ elementos, textos }),
      [medida(0, 4), medida(1, 2.5)],
      new Set(),
    );
    expect(defectos).toHaveLength(1);
    expect(defectos[0]?.mensaje).toContain('2,5:1');
    expect(defectos[0]?.implicados[0]?.caja).toEqual(caja(0, 0, 100, 32));
  });

  it('los controles deshabilitados están exentos', () => {
    const textos = [trozo(2, caja(0, 0, 100, 12), { deshabilitado: true })];
    expect(
      contrastes(
        instantanea({ elementos, textos }),
        [medida(0, 1.5), medida(0, 1, { pixeles: 0 })],
        new Set(),
      ),
    ).toEqual([]);
  });
});

describe('texto que no se ve', () => {
  it('un texto que no deja ni un píxel', () => {
    const textos = [trozo(1, caja(0, 0, 100, 20), { texto: 'Resumen' })];
    const defectos = contrastes(
      instantanea({ elementos, textos }),
      [medida(0, Number.NaN, { pixeles: 0 })],
      new Set(),
    );
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      [
        'invisible',
        '«Resumen» no se ve: no deja ni un píxel en la captura. Algo lo tapa o tiene el color de su fondo',
      ],
    ]);
  });

  it('si ya se sabe qué lo tapa, no se repite', () => {
    const textos = [trozo(1, caja(0, 0, 100, 20))];
    expect(
      contrastes(instantanea({ elementos, textos }), [medida(0, Number.NaN, { pixeles: 0 })], new Set([0])),
    ).toEqual([]);
  });

  it('un signo diminuto puede no dejar píxeles distintos', () => {
    const textos = [trozo(1, caja(0, 0, 1.5, 1.5))];
    expect(
      contrastes(instantanea({ elementos, textos }), [medida(0, Number.NaN, { pixeles: 0 })], new Set()),
    ).toEqual([]);
  });
});
