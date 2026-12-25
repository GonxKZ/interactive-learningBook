import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { leerDibujo } from '../../laboratorio/revision/dibujado.ts';
import type { AtributosDePieza } from '../../laboratorio/vista.ts';
import { Grafo } from './Grafo.tsx';
import type { Arista } from './Grafo.tsx';

const NODOS = [
  { id: 'arriba', texto: 'libre', x: 0, y: 0 },
  { id: 'abajo', texto: 'lleno', x: 1, y: 1 },
];

const SIN_ESTADO: Omit<AtributosDePieza, 'data-pieza' | 'aria-label'> = {
  'data-elegida': undefined,
  'data-senalada': undefined,
  'data-cambiada': undefined,
  'data-vecina': undefined,
  role: 'button',
  tabIndex: -1,
};

const elementosCon = (aristas: readonly Arista[]) =>
  leerDibujo(
    renderToStaticMarkup(
      <Grafo
        nodos={NODOS}
        aristas={aristas}
        cifras={5}
        pieza={(id) => ({ ...SIN_ESTADO, 'data-pieza': id, 'aria-label': id })}
        relacion={(desde, hacia) => ({
          ...{ 'data-relacion': `${desde} ${hacia}`, 'data-encendida': undefined },
          ...{ 'data-desde': desde, 'data-hacia': hacia },
        })}
      />,
    ),
  ).map(({ atributos, texto }) => ({
    clase: atributos.get('class') ?? '',
    estilo: atributos.get('style') ?? '',
    atributos,
    texto,
  }));

describe('las aristas de un grafo', () => {
  it('la de un nodo a sí mismo da la vuelta por fuera del dibujo', () => {
    const dibujado = elementosCon([
      { desde: 'arriba', hacia: 'arriba', texto: 'sigue libre', dirigida: true },
      { desde: 'abajo', hacia: 'abajo' },
      { desde: 'arriba', hacia: 'abajo' },
    ]);
    const vueltas = dibujado.filter(({ clase }) => clase === 'formas-vuelta');
    expect(vueltas.map(({ atributos }) => atributos.has('data-abajo'))).toEqual([false, true]);
    expect(vueltas.map(({ atributos }) => atributos.has('data-dirigida'))).toEqual([true, false]);
    expect(dibujado.filter(({ clase }) => clase === 'formas-arista')).toHaveLength(1);
    expect(dibujado.filter(({ texto }) => texto === 'sigue libre')).toHaveLength(1);
  });

  it('una vuelta no es una relación: una pieza no se relaciona consigo misma', () => {
    const dibujado = elementosCon([
      { desde: 'arriba', hacia: 'arriba' },
      { desde: 'arriba', hacia: 'abajo' },
    ]);
    const relaciones = dibujado.flatMap(({ atributos }) => atributos.get('data-relacion') ?? []);
    expect(relaciones).toEqual(['arriba abajo']);
  });

  it('se guarda sitio arriba o abajo solo donde hay vueltas', () => {
    const deEstilo = (aristas: readonly Arista[]) =>
      elementosCon(aristas).find(({ clase }) => clase === 'formas-grafo')?.estilo;
    expect(deEstilo([{ desde: 'arriba', hacia: 'abajo' }])).toContain('--sitio-arriba:0;--sitio-abajo:0');
    expect(deEstilo([{ desde: 'arriba', hacia: 'arriba' }])).toContain('--sitio-arriba:1;--sitio-abajo:0');
    expect(deEstilo([{ desde: 'abajo', hacia: 'abajo' }])).toContain('--sitio-arriba:0;--sitio-abajo:1');
  });

  it('la de ida y la de vuelta se apartan, y la que va sola no', () => {
    const apartadas = (aristas: readonly Arista[]) =>
      elementosCon(aristas)
        .filter(({ clase }) => clase === 'formas-arista')
        .map(({ atributos }) => atributos.has('data-de-vuelta'));
    expect(
      apartadas([
        { desde: 'arriba', hacia: 'abajo' },
        { desde: 'abajo', hacia: 'arriba' },
      ]),
    ).toEqual([true, true]);
    expect(apartadas([{ desde: 'arriba', hacia: 'abajo' }])).toEqual([false]);
  });
});
