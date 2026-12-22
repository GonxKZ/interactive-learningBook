import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  FUERZAS_DE_L,
  GRAMATICA_DE_L,
  analizar,
  aplicarArreglo,
  conflictosLL1,
  escribirError,
  motorPratt,
} from '../../src/domain/lenguaje-l/index.ts';

const guia = readFileSync('docs/guias/componentes/lenguaje-l.md', 'utf8');

describe('la guía de L', () => {
  it('enseña la salida que da de verdad su primer ejemplo', () => {
    const { texto, errores, comprobado } = analizar('fn principal() {\n  sea total = 1 + 2.0;\n}');
    const [error] = errores;
    if (error?.arreglo === undefined || error.arreglo === null) throw new Error('No hay arreglo');
    expect(errores).toHaveLength(1);
    expect(comprobado).toBeNull();
    expect(guia).toContain(
      `\`\`\`\n${escribirError(texto, error)}\n${aplicarArreglo(texto, error.arreglo)}\n\`\`\``,
    );
  });

  it('dice bien qué árbol sale al cambiar la fuerza de la suma', () => {
    const suma = { fuerza: 75, asociatividad: 'izquierda' } as const;
    const fuerzas = { ...FUERZAS_DE_L, infijos: { ...FUERZAS_DE_L.infijos, '+': suma } };
    const { estado } = motorPratt.reducir(motorPratt.iniciar({ fuente: '1 + 2 * 3', fuerzas }), 'salir');
    expect(estado.vista.nodos.at(-1)?.rotulo).toBe('*');
  });

  it('cuenta bien los conflictos de la gramática', () => {
    expect(conflictosLL1(GRAMATICA_DE_L)).toHaveLength(5);
    expect(guia).toContain('L tiene cinco.');
  });
});
