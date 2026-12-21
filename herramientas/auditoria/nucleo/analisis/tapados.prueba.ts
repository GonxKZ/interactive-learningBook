import { describe, expect, it } from 'vitest';
import { caja, control, elemento, instantanea, trozo } from '../_pruebas/fabrica.ts';
import { tapados } from './tapados.ts';

const elementos = [
  elemento('p'),
  elemento('aside.nota'),
  elemento('button', { descripcion: 'button «Paso»' }),
];

describe('lo que queda debajo de otra cosa', () => {
  it('un texto con otro elemento pintado encima', () => {
    const defectos = tapados(
      instantanea({
        elementos,
        textos: [trozo(0, caja(0, 0, 100, 12), { texto: 'La TLB guarda' })],
        tapados: [{ trozo: 0, tapa: 1, puntos: 3, de: 5 }],
      }),
    );
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      ['tapado', '«La TLB guarda» queda debajo de aside.nota en 3 de 5 puntos'],
    ]);
    expect(defectos[0]?.implicados.map(({ selector }) => selector)).toEqual(['p', 'aside.nota']);
  });

  it('un control que no se puede pulsar porque en su centro responde otro', () => {
    const defectos = tapados(
      instantanea({
        elementos,
        controles: [control(2, caja(0, 0, 44, 44), { alcance: null, tapadoPor: 1 })],
      }),
    );
    expect(defectos.map(({ mensaje }) => mensaje)).toEqual([
      'button «Paso» no se puede pulsar: en su centro responde aside.nota',
    ]);
  });

  it('un control que no responde en su centro aunque nada lo tape', () => {
    const defectos = tapados(
      instantanea({
        elementos,
        controles: [control(2, caja(0, 0, 44, 44), { alcance: null, tapadoPor: null })],
      }),
    );
    expect(defectos.map(({ mensaje }) => mensaje)).toEqual([
      'button «Paso» no responde al puntero en su centro',
    ]);
  });

  it('un control deshabilitado no tiene por qué responder', () => {
    const controles = [control(2, caja(0, 0, 44, 44), { alcance: null, tapadoPor: 1, deshabilitado: true })];
    expect(tapados(instantanea({ elementos, controles }))).toEqual([]);
  });
});
