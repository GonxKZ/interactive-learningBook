import { describe, expect, it } from 'vitest';
import { evidenciaDePrueba } from '../../../pruebas/visores/evidencia.ts';
import { entregarEvidencia, evidenciaEntregada, evidenciaSiEntregada } from './almacen.ts';

describe('la evidencia que usan los visores', () => {
  it('sin entregar, explica quién tiene que entregarla y permite consultarla sin fallar', () => {
    expect(evidenciaSiEntregada()).toBeNull();
    expect(() => evidenciaEntregada()).toThrow(/composición.*entregarEvidencia/u);
  });

  it('entregada, es la que se entregó', () => {
    const evidencia = evidenciaDePrueba();
    entregarEvidencia(evidencia);
    expect(evidenciaSiEntregada()).toBe(evidencia);
    expect(evidenciaEntregada()).toBe(evidencia);
  });
});
