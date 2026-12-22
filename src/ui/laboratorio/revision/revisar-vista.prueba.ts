import { describe, expect, it } from 'vitest';
import { CON_LOS_MANDOS_EN_EL_DIBUJO, DEFECTUOSAS, vistaDelTurno } from './_pruebas/vistas-del-turno.tsx';
import { explicarVista } from './defectos.ts';
import { revisarVista } from './revisar-vista.ts';

describe('la revisión de una vista', () => {
  it('no encuentra nada que decir de una bien hecha', () => {
    expect(explicarVista(revisarVista(vistaDelTurno))).toBe('');
  });

  it.each(CON_LOS_MANDOS_EN_EL_DIBUJO)('ni de una con los mandos en el dibujo: %s', (_, vista) => {
    expect(explicarVista(revisarVista(vista))).toBe('');
  });

  it.each(DEFECTUOSAS)('avisa si %s', (_, regla, dice, vista) => {
    const defectos = revisarVista(vista);
    expect(explicarVista(defectos)).toMatch(dice);
    expect(new Set(defectos.map((defecto) => defecto.regla))).toEqual(new Set([regla]));
  });
});
