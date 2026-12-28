import { describe, expect, it } from 'vitest';
import { motorDeTipos, partirEnFichas } from '#dominio/lenguaje-l/index.ts';
import { formaDe, levantar } from './muro.ts';

const de = (fuente: string) => {
  const { guion, vista } = motorDeTipos.iniciar({ fuente });
  const juicios = guion.flatMap((suceso) => (suceso.tipo === 'juicio' ? [suceso.juicio] : []));
  return levantar(vista.texto, partirEnFichas(vista.texto).fichas, juicios);
};
const escribir = ({ fichas, ladrillos }: ReturnType<typeof de>[number]): readonly string[] =>
  ladrillos.map(
    ({ desde, hasta, altura }) =>
      `${altura} ${fichas
        .slice(desde, hasta)
        .map(({ texto }) => texto)
        .join(' ')}`,
  );

describe('levantar', () => {
  it('apoya cada trozo en los que lleva dentro', () => {
    const [cabecera, , vuelve, llave] = de(
      'fn f(p: Num, d: Ent) -> Num {\n    sea a = 2;\n    devuelve p * num(d + a);\n}\n',
    );
    expect(cabecera?.ladrillos).toEqual([]);
    expect(cabecera?.techos.map(({ regla }) => regla)).toEqual(['funcion']);
    expect(vuelve === undefined ? [] : escribir(vuelve)).toEqual([
      '0 p',
      '0 num',
      '0 d',
      '0 a',
      '1 d + a',
      '2 num ( d + a )',
      '3 p * num ( d + a )',
      '4 devuelve p * num ( d + a ) ;',
    ]);
    expect(llave).toMatchObject({ ladrillos: [], techos: [], texto: '}' });
  });

  it('dos ladrillos de la misma altura no se pisan', () => {
    for (const { ladrillos } of de('sea a = (1 + 2) * -3 < 4 * (5 - 6) y no (cierto o 7 == 8);\n'))
      for (const uno of ladrillos)
        for (const otro of ladrillos)
          if (uno !== otro && uno.altura === otro.altura)
            expect(uno.hasta <= otro.desde || otro.hasta <= uno.desde).toBe(true);
  });
});

describe('formaDe', () => {
  it.each([
    ['Ent', 'entero'],
    ['fn(Ent) -> Num', 'funcion'],
    ['Particula', 'estructura'],
    ['?', 'ninguna'],
    ['bien', 'ninguna'],
  ])('la de %s es %s', (tipo, forma) => {
    expect(formaDe(tipo)).toBe(forma);
  });
});
