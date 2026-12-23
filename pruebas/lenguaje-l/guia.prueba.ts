import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  FUERZAS_DE_L,
  GRAMATICA_DE_L,
  PROGRAMAS,
  analizar,
  aplicarArreglo,
  compilar,
  conflictosLL1,
  ejecutar,
  ejecutarEnMaquina,
  emitirIr,
  escribirError,
  escribirModulo,
  escribirModuloDeIr,
  interpretar,
  motorPratt,
  moverParticulas,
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

  it('ejecuta los programas como dice', () => {
    const { comprobado } = analizar('fn principal() { escribe("hola"); escribe(texto(7 / 0)); }');
    if (comprobado === null) throw new Error('El programa de la guía tiene errores');
    for (const implementacion of [interpretar, ejecutarEnMaquina]) {
      expect(ejecutar(implementacion, comprobado)).toEqual({
        salida: ['hola'],
        fallo: { clase: 'division-por-cero', sitio: { linea: 1, columna: 51 } },
        gastado: 1,
      });
    }
  });

  it('mueve la partícula hasta donde dice', () => {
    const { comprobado } = analizar(PROGRAMAS.REGLAS);
    if (comprobado === null) throw new Error('Las reglas tienen errores');
    const particula = { id: 7n, x: 10, y: 1.5, vx: 2, vy: -3, edad: 0n };
    const { particulas } = moverParticulas(ejecutarEnMaquina(comprobado), [particula], 0.1);
    expect(guia).toContain(`console.log(particulas[0]?.vy); // ${String(particulas[0]?.vy)}`);
  });

  it('enseña el código que sale de verdad', () => {
    const { comprobado } = analizar('fn doble(n: Ent) -> Ent { devuelve n * 2; }');
    if (comprobado === null) throw new Error('El programa de la guía tiene errores');
    expect(guia).toContain(`\`\`\`\n${escribirModulo(compilar(comprobado))}\n\`\`\``);
  });

  it('enseña el LLVM IR que sale de verdad', () => {
    const { comprobado } = analizar('fn doble(n: Ent) -> Ent { devuelve n * 2; }');
    if (comprobado === null) throw new Error('El programa de la guía tiene errores');
    const [doble = ''] = escribirModuloDeIr(emitirIr(comprobado)).split('\n\n');
    expect(guia).toContain(`\`\`\`llvm\n${doble}\n\`\`\``);
  });

  it('cuenta bien los conflictos de la gramática', () => {
    expect(conflictosLL1(GRAMATICA_DE_L)).toHaveLength(5);
    expect(guia).toContain('L tiene cinco.');
  });
});
