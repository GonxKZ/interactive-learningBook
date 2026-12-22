import { describe, expect, it } from 'vitest';
import { avisoDe, LARGO_DEL_AVISO } from './en-obras.ts';

const simulador = { que: 'un simulador', falta: 'Todavía se está construyendo' };

describe('el aviso de lo que falta', () => {
  it('sin título dice qué habrá y cómo va', () => {
    expect(avisoDe(simulador)).toBe('Aquí irá un simulador. Todavía se está construyendo.');
    expect(avisoDe({ ...simulador, titulo: null })).toBe(avisoDe(simulador));
  });

  it('con título lo dice, y no repite el punto con el que acabe', () => {
    const conPunto = avisoDe({ ...simulador, titulo: 'El inodo y sus punteros.' });
    expect(conPunto).toBe('Aquí irá un simulador: «El inodo y sus punteros».');
    expect(avisoDe({ ...simulador, titulo: 'El inodo y sus punteros' })).toBe(conPunto);
  });

  it('un título con el que no cabría en dos renglones se calla entero', () => {
    const justo = LARGO_DEL_AVISO - 'Aquí irá un simulador: «».'.length;
    expect(avisoDe({ ...simulador, titulo: 'a'.repeat(justo) })).toHaveLength(LARGO_DEL_AVISO);
    expect(avisoDe({ ...simulador, titulo: 'a'.repeat(justo + 1) })).toBe(avisoDe(simulador));
  });
});
