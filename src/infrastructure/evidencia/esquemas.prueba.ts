import { describe, expect, it } from 'vitest';
import { leerManifiesto } from './esquemas.ts';

const conEspera = (espera?: unknown): unknown => ({
  id: 'prueba/hola',
  titulo: 'Hola',
  archivos: ['hola.c'],
  pasos: [
    {
      id: 'ejecutar',
      titulo: 'Ejecutar',
      orden: './hola',
      ...(espera === undefined ? {} : { espera }),
    },
  ],
  determinista: true,
});

const CLASES =
  '«clase» tiene que ser exito, avisa, no-compila, no-enlaza, termina-con, muere-por o detectado-por';

describe('un paso que no dice bien qué espera', () => {
  it('sin «espera», pone un ejemplo de lo que falta', () => {
    expect(leerManifiesto(conEspera())).toEqual({
      bien: false,
      motivo: 'pasos.0.espera: falta: cada paso dice qué tiene que ocurrir, por ejemplo { "clase": "exito" }',
    });
  });

  it.each([{}, { clase: 'éxito' }, { clase: 'muere' }, { clase: 'exito ' }])(
    'con %j, dice qué clases hay',
    (espera) => {
      expect(leerManifiesto(conEspera(espera))).toEqual({
        bien: false,
        motivo: `pasos.0.espera.clase: ${CLASES}`,
      });
    },
  );

  it('si no es un objeto, lo dice como cualquier otro campo', () => {
    const leido = leerManifiesto(conEspera('exito'));
    expect(leido.bien).toBe(false);
    if (!leido.bien) {
      expect(leido.motivo).toMatch(/^pasos\.0\.espera: /u);
      expect(leido.motivo).not.toContain('«clase»');
      expect(leido.motivo).not.toContain('falta:');
    }
  });

  it('con una clase buena, señala el campo que le falta', () => {
    const leido = leerManifiesto(conEspera({ clase: 'avisa' }));
    expect(leido.bien).toBe(false);
    if (!leido.bien) expect(leido.motivo).toMatch(/^pasos\.0\.espera\.diagnostico: /u);
  });

  it('cada clase de la lista se acepta', () => {
    const buenas = [
      { clase: 'exito' },
      { clase: 'avisa', diagnostico: '[-Wshadow]' },
      { clase: 'no-compila', diagnostico: 'error' },
      { clase: 'no-enlaza', diagnostico: 'undefined reference' },
      { clase: 'termina-con', codigo: 3 },
      { clase: 'muere-por', senal: 'SIGSEGV' },
      { clase: 'detectado-por', herramienta: 'address', aviso: 'heap-use-after-free' },
    ];
    expect(buenas.map(({ clase }) => clase).join(', ')).toBe(
      CLASES.replace('«clase» tiene que ser ', '').replace(' o ', ', '),
    );
    for (const espera of buenas) expect(leerManifiesto(conEspera(espera)).bien).toBe(true);
  });
});
