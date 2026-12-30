import { describe, expect, it } from 'vitest';
import { crearRed } from '#dominio/ontologia/red.ts';
import { vistasDe } from './alrededor.ts';

const palabra = (id: string, necesita: readonly string[] = []) => ({
  id,
  nombre: id,
  vecinos: necesita.map((termino) => ({ termino, vinculo: 'presupone' as const, explicacion: 'Porque sí.' })),
});
const red = crearRed([
  palabra('bit'),
  palabra('byte', ['bit']),
  palabra('objeto', ['byte']),
  palabra('puntero', ['objeto']),
  palabra('sola'),
]);

describe('lo que sale en la lámina de una palabra', () => {
  it('empieza por todas las que tienen que ver con ella y acaba en ella sola', () => {
    const vistas = vistasDe(red, 'objeto');
    expect(vistas.map(({ palabras }) => palabras.length)).toEqual([4, 3, 2, 1]);
    expect(vistas[0]?.aviso).toBe(
      '«objeto» descansa sobre 2 palabras: léelas de abajo arriba. Sin ella no se entendería 1 palabra. Tócala otra vez para leer su ficha.',
    );
    expect(vistas[1]?.palabras).toEqual(['objeto', 'byte', 'puntero']);
    expect(vistas[1]?.aviso).toContain('Aquí salen solo las que se enlazan con ella.');
    // Se queda la que más palabras sostiene.
    expect(vistas[2]?.palabras).toEqual(['objeto', 'byte']);
    expect(vistas[2]?.aviso).toContain(
      'Aquí sale 1 de las 2 que se enlazan con ella; las demás, en su ficha.',
    );
    expect(vistas[3]?.aviso).toContain('Las demás están en su ficha.');
  });

  it('con una sola debajo no se habla de leerlas', () => {
    expect(vistasDe(red, 'byte')[0]?.aviso).toContain('«byte» descansa sobre 1 palabra: empieza por ella.');
  });

  it('una que no se enlaza con ninguna sale sola, y no se dice que falten', () => {
    expect(vistasDe(red, 'sola')).toEqual([
      {
        palabras: ['sola'],
        aviso:
          '«sola» no descansa sobre ninguna otra del glosario. Ninguna otra la pide todavía. Tócala otra vez para leer su ficha.',
      },
    ]);
  });

  it('con más de cuarenta encima, empieza por las que se enlazan con ella', () => {
    const muchas = Array.from({ length: 41 }, (_, i) => palabra(`p-${i}`, [i === 0 ? 'base' : 'p-0']));
    const [primera] = vistasDe(crearRed([palabra('base'), ...muchas]), 'base');
    expect(primera?.palabras).toEqual(['base', 'p-0']);
    expect(primera?.aviso).toContain('Sin ella no se entenderían 41 palabras.');
  });
});
