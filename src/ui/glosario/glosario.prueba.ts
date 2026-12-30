import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../pruebas/editorial/banco.ts';
import { crearLibroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { crearRed } from '#dominio/ontologia/red.ts';

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, 60_000);
afterAll(() => banco.cerrar());

const { terminos, plan } = crearLibroDePrueba().contenido;
const palabra = (id: string, necesita: readonly string[] = []) => ({
  id,
  nombre: id,
  vecinos: necesita.map((termino) => ({ termino, vinculo: 'presupone' as const, explicacion: 'Porque sí.' })),
});
const red = crearRed([
  palabra('bit'),
  palabra('byte', ['bit']),
  palabra('objeto', ['byte', 'bit']),
  palabra('ámbito'),
]);

describe('el vocabulario en estratos', () => {
  it('pone abajo del todo las que no piden ninguna otra y encima las que descansan sobre ellas', async () => {
    const html = await banco.dibujar('/src/ui/glosario/Estratos.astro', { props: { red, plan } });
    const palabras = [...html.matchAll(/data-palabra="([^"]+)"/gu)].map(([, id]) => id);
    expect(palabras).toEqual(['objeto', 'byte', 'ámbito', 'bit']);
    expect([...html.matchAll(/Estrato (\d)/gu)].map(([, numero]) => numero)).toEqual(['3', '2', '1']);
    expect(html).toContain('href="/glosario/objeto/"');
    expect(html).toContain('data-necesita="byte bit"');
    // Solo el de abajo dice por dónde se empieza: que no pidan otra palabra no quiere decir que se entiendan solas.
    expect(html.match(/Por aquí se puede empezar/gu)).toHaveLength(1);
  });

  it('cuantas más palabras sostiene una, más grande va, hasta un tope', async () => {
    const muchas = Array.from({ length: 400 }, (_, i) => palabra(`p-${i}`, ['bit']));
    const html = await banco.dibujar('/src/ui/glosario/Estratos.astro', {
      props: { red: crearRed([palabra('bit'), palabra('sola'), ...muchas]), plan },
    });
    const cuerpos = [...html.matchAll(/--cuerpo: ([\d.]+)"[\s\S]*?data-palabra="([^"]+)"/gu)];
    const cuerpoDe = (id: string) => Number(cuerpos.find(([, , otra]) => otra === id)?.[1]);
    expect(cuerpoDe('sola')).toBe(1);
    expect(cuerpoDe('bit')).toBe(1.75);
  });

  it('en la página de una palabra, lo que hay que saber antes va en orden de lectura', async () => {
    const html = await banco.dibujar('/src/ui/glosario/Camino.astro', { props: { red, termino: 'objeto' } });
    expect([...html.matchAll(/<a href="\/glosario\/([^/"]+)\/"/gu)].map(([, id]) => id)).toEqual([
      'bit',
      'byte',
    ]);
    expect(html).not.toContain('Descansan sobre ella');
    expect(html).toContain('href="/glosario/#palabra-objeto"');
  });

  it('las palabras del libro de prueba caben en su sitio', () => {
    expect(crearRed([...terminos.values()]).palabras).toHaveLength(terminos.size);
  });
});
