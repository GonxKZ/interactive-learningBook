import { describe, expect, it } from 'vitest';
import { mesaDeContar } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor } = mesaDeContar;
const SIGUE: Accion = { tipo: 'sigue' };
const TEXTO = 'al  mar\n';

const hacer = (configuracion: Configuracion, ...acciones: readonly Accion[]) => {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const veces = (cuantas: number): readonly Accion[] => Array.from({ length: cuantas }, () => SIGUE);
const valor = (estado: Estado, id: string) => motor.examinar(estado, id)?.valor;

describe('letra a letra', () => {
  it('de una vez, las tres suman algo con cada letra', () => {
    const { textos } = hacer({ texto: TEXTO, manera: 'de-una-vez' }, ...veces(8));
    expect([textos[0], textos[1], textos[7]]).toEqual([
      'Con la `a`, las letras y las palabras suman uno, y las líneas, cero.',
      'Con la `l`, las letras suman uno, y las líneas y las palabras, cero.',
      'Con el salto de línea, las letras y las líneas suman uno, y las palabras, cero. En total, 8 letras, 1 línea y 2 palabras.',
    ]);
  });

  it('a mano, lo que no le toca a una letra ni se toca', () => {
    const { textos } = hacer({ texto: TEXTO, manera: 'a-mano' }, ...veces(3));
    expect(textos).toEqual([
      'Con la `a` suben las letras y las palabras. La cuenta de las líneas no se toca.',
      'Con la `l` solo suben las letras. Las cuentas de las líneas y las palabras no se tocan.',
      'Con el espacio solo suben las letras. Las cuentas de las líneas y las palabras no se tocan.',
    ]);
  });

  it('con tres vueltas se lee el texto entero por cada cuenta', () => {
    const { estado, textos } = hacer({ texto: TEXTO, manera: 'tres-vueltas' }, ...veces(17));
    expect(textos.at(-1)).toBe('Vuelta de las palabras. Con la `a` se suma 1.');
    expect(valor(estado, 'partes')).toBe('8 letras, 1 línea y 1 palabra');
    expect(valor(estado, 'miradas')).toBe('17 letras');
    expect(motor.examinar(estado, 'miradas')?.explicacion).toContain('al acabar son 24.');
  });

  it('la de las palabras recuerda si está dentro de una', () => {
    const trasDos = hacer({ texto: TEXTO, manera: 'de-una-vez' }, ...veces(2)).estado;
    const trasTres = hacer({ texto: TEXTO, manera: 'de-una-vez' }, ...veces(3)).estado;
    const recuerda = (estado: Estado) => motor.examinar(estado, 'parte/palabras')?.explicacion;
    expect(valor(trasDos, 'parte/palabras')).toBe('1 palabra');
    expect(recuerda(trasDos)).toMatch(/Ahora está dentro de una\.$/u);
    expect(recuerda(trasTres)).toMatch(/Ahora está fuera\.$/u);
  });
});

it('al cambiar de manera se empieza otra vez, y al final sale lo mismo', () => {
  const { estado } = hacer({ texto: TEXTO, manera: 'a-mano' }, SIGUE, {
    tipo: 'manera',
    manera: 'tres-vueltas',
  });
  expect(estado).toEqual({ texto: TEXTO, manera: 'tres-vueltas', dadas: 0 });
  const finales = (['a-mano', 'tres-vueltas', 'de-una-vez'] as const).map((manera) =>
    valor(hacer({ texto: TEXTO, manera }, ...veces(24)).estado, 'partes'),
  );
  expect(new Set(finales)).toEqual(new Set(['8 letras, 1 línea y 2 palabras']));
});
