import { describe, expect, it } from 'vitest';
import { evidenciaDePrueba } from '../../../pruebas/visores/evidencia.ts';
import { entregarEvidencia, evidenciaEntregada } from './almacen.ts';

describe('la evidencia que usan los visores', () => {
  it('sin entregar, explica quién tiene que entregarla', () => {
    expect(() => evidenciaEntregada()).toThrow(/composición.*entregarEvidencia/u);
  });

  it('entregada, es la que se entregó', () => {
    const evidencia = evidenciaDePrueba();
    entregarEvidencia(evidencia);
    expect(evidenciaEntregada()).toBe(evidencia);
  });
});
