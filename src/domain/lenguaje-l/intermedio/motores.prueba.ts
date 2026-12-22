import { describe, expect, it } from 'vitest';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { escribirPiezas, revisarMotor } from '../_pruebas/revisar-motor.ts';
import * as PROGRAMAS from '../programas.ts';
import { bajar } from './bajar.ts';
import { ESTRATEGIAS, ORDENES } from './flujo.ts';
import { motorDeFlujo, NOMBRES_DE_ANALISIS } from './motor-de-flujo.ts';
import { motorDeOptimizador, type ConfiguracionDeOptimizador } from './motor-de-optimizador.ts';
import { motorDeRegistros } from './motor-de-registros.ts';
import { motorDeSsa, type ConfiguracionDeSsa } from './motor-de-ssa.ts';
import { elegirFuncion } from './piezas-de-ir.ts';
import { construirSsaDeBraun } from './ssa-de-braun.ts';
import { construirSsa } from './ssa.ts';

/** Un bucle con una variable que cambia dentro, un `si` y una cuenta que se repite. */
const SUMA = `fn suma(tope: Ent) -> Ent {
  var total = 0;
  para i en 0..tope {
    si i % 2 == 0 { total = total + tope * 2; } sino { total = total + 1; }
  }
  devuelve total + tope * 2;
}
fn principal() { escribe(texto(suma(3))); }`;

/** Cada pase encuentra aquí algo que hacer. */
const CON_DE_TODO = `fn doble(n: Ent) -> Ent { devuelve n * 2; }
fn principal() {
  sea lado = 2.0;
  var x = 0.5;
  para i en 0..doble(2) {
    sea area = lado * lado;
    sea otra = lado * lado * 1.0;
    si 1 > 2 { escribe("nunca"); }
    x = x + area / x + otra / x;
  }
  escribe(texto(x));
}`;

const historia = (relato: readonly string[]): string => `${relato.join('\n')}\n`;

describe('el motor de SSA', () => {
  const dela = { fuente: SUMA, funcion: 'suma' };
  it.each<[string, ConfiguracionDeSsa]>([
    ['minima', { ...dela, metodo: 'cytron', forma: 'minima' }],
    ['podada', dela],
    ['braun', { ...dela, metodo: 'braun' }],
  ])('cuenta la construcción %s y acaba con la función de siempre', async (nombre, configuracion) => {
    const { relato, defectos, estados } = revisarMotor(motorDeSsa, configuracion);
    expect(defectos).toEqual([]);
    const ultimo = estados.at(-1);
    if (ultimo === undefined) throw new Error('No hay ningún estado');
    const { elegida } = elegirFuncion(configuracion);
    if (elegida === null) throw new Error('El programa tiene errores');
    const { funcion } = elegida;
    const { metodo, forma } = configuracion;
    expect(ultimo.vista.funcion).toEqual(
      metodo === 'braun' ? construirSsaDeBraun(funcion) : construirSsa(funcion, forma),
    );
    await expect(`${historia(relato)}\n${escribirPiezas(motorDeSsa, ultimo)}\n`).toMatchFileSnapshot(
      `../_pruebas/historias/ssa-${nombre}.txt`,
    );
  });
});

describe('el motor de flujo de datos', () => {
  it.each(NOMBRES_DE_ANALISIS)('cuenta el análisis %s', async (analisis) => {
    const { relato, defectos, estados } = revisarMotor(motorDeFlujo, {
      fuente: SUMA,
      funcion: 'suma',
      analisis,
    });
    expect(defectos).toEqual([]);
    const ultimo = estados.at(-1);
    if (ultimo === undefined) throw new Error('No hay ningún estado');
    await expect(`${historia(relato)}\n${escribirPiezas(motorDeFlujo, ultimo)}\n`).toMatchFileSnapshot(
      `../_pruebas/historias/flujo-${analisis}.txt`,
    );
  });

  it('evalúa más o menos bloques según el orden y la estrategia, y siempre acaba en lo mismo', () => {
    const cuentas = ESTRATEGIAS.flatMap((estrategia) =>
      ORDENES.map((orden) => {
        const configuracion = {
          fuente: SUMA,
          funcion: 'suma',
          analisis: 'vivas',
          estrategia,
          orden,
        } as const;
        const { estados, defectos } = revisarMotor(motorDeFlujo, configuracion);
        expect(defectos).toEqual([]);
        return `${estrategia} ${orden}: ${estados.at(-1)?.vista.evaluaciones}`;
      }),
    );
    expect(cuentas).toMatchInlineSnapshot(`
      [
        "vueltas a-favor: 21",
        "vueltas escrito: 28",
        "vueltas en-contra: 28",
        "lista a-favor: 12",
        "lista escrito: 20",
        "lista en-contra: 20",
      ]
    `);
  });

  it('también mira la función en forma SSA', () => {
    const { estados, defectos } = revisarMotor(motorDeFlujo, {
      fuente: SUMA,
      funcion: 'suma',
      analisis: 'constantes',
      enSsa: true,
    });
    expect(defectos).toEqual([]);
    expect(estados.at(-1)?.vista.funcion?.registros.some(({ version }) => version > 0)).toBe(true);
  });
});

describe('el motor del optimizador', () => {
  it('cuenta cada pase y comprueba el programa', async () => {
    const { relato, defectos, estados } = revisarMotor(motorDeOptimizador, {
      fuente: CON_DE_TODO,
      pases: ['copiar', 'caminos', 'copias', 'constantes', 'sencillas', 'repetidas', 'bucles', 'muertas'],
    });
    expect(defectos).toEqual([]);
    const ultimo = estados.at(-1);
    if (ultimo === undefined) throw new Error('No hay ningún estado');
    await expect(`${historia(relato)}\n${escribirPiezas(motorDeOptimizador, ultimo)}\n`).toMatchFileSnapshot(
      '../_pruebas/historias/optimizador.txt',
    );
  });
});

describe('lo que cuenta el optimizador de cada pase', () => {
  const contar = (fuente: string, pases: ConfiguracionDeOptimizador['pases']): readonly string[] =>
    revisarMotor(motorDeOptimizador, { fuente, pases }).relato;
  const RAIZ = `fn principal() {
  var s = 0.0;
  sea x = raiz(3.0);
  para i en 0..10 { s = s + raiz(x * 2.0); }
  escribe(texto(s));
}`;

  it('una cuenta que sale de un bucle se mueve de bloque', () => {
    const relato = contar(RAIZ, ['copias', 'bucles']).join('\n');
    expect(relato).toMatch(/`%\d+ = mul_n x\.1, 2\.0` pasa de `para\.1\.vuelta` a `entrada`\./u);
    expect(relato).not.toContain('no ha cambiado nada');
  });

  it('un bloque que se junta con otro se nombra', () => {
    const relato = contar('fn principal() { si cierto { escribe("a"); } escribe("b"); }', ['constantes']);
    expect(relato.join('\n')).toMatch(/El bloque `si\.1\.\w+` se ha juntado con `entrada`\./u);
    expect(relato.join('\n')).not.toContain('no ha encontrado nada');
  });

  it('y si no hay nada que hacer, lo dice', () => {
    expect(contar('fn principal() { escribe("a"); }', ['bucles']).join('\n')).toContain(
      'Este pase no ha encontrado nada que cambiar en la función.',
    );
  });
});

describe('los programas largos', () => {
  const REPITE = (veces: number): string =>
    `fn principal() { var x = 1; ${'si cierto{}'.repeat(veces)} escribe(texto(x)); }`;

  it('el instrumento dice que no los admite, aunque estén bien', () => {
    const { vista } = motorDeSsa.iniciar({ fuente: REPITE(800) });
    expect(vista.errores.map(({ codigo, mensaje }) => [codigo, mensaje])).toEqual([
      [
        'largo-para-el-instrumento',
        `El programa tiene ${REPITE(800).length} letras y este instrumento admite 8000.`,
      ],
    ]);
    expect(motorDeSsa.iniciar({ fuente: REPITE(700) }).vista.errores).toEqual([]);
  });

  it('el método de Braun aguanta miles de `si` seguidos', () => {
    const [funcion] = bajar(comprobar(REPITE(2200))).funciones.values();
    if (funcion === undefined) throw new Error('No hay ninguna función');
    const phis = construirSsaDeBraun(funcion).bloques.flatMap(({ instrucciones }) =>
      instrucciones.filter(({ operacion }) => operacion === 'phi'),
    );
    expect(phis).toEqual([]);
  });
});

describe('el motor del reparto de registros', () => {
  it.each(['coloreado', 'barrido', 'barrido-con-huecos'] as const)('cuenta el %s', async (metodo) => {
    const { relato, defectos, estados } = revisarMotor(motorDeRegistros, {
      fuente: SUMA,
      funcion: 'suma',
      metodo,
      registros: 4,
      pases: ['repetidas', 'constantes'],
    });
    expect(defectos).toEqual([]);
    const ultimo = estados.at(-1);
    if (ultimo === undefined) throw new Error('No hay ningún estado');
    await expect(`${historia(relato)}\n${escribirPiezas(motorDeRegistros, ultimo)}\n`).toMatchFileSnapshot(
      `../_pruebas/historias/registros-${metodo}.txt`,
    );
  });
});

describe('los cuatro motores', () => {
  const ROTO = { fuente: 'sea a = b;' };
  it('con errores no hacen nada, y los enseñan', () => {
    const vistas = [
      revisarMotor(motorDeSsa, ROTO),
      revisarMotor(motorDeFlujo, { ...ROTO, analisis: 'vivas' }),
      revisarMotor(motorDeOptimizador, { ...ROTO, pases: ['copias'] }),
      revisarMotor(motorDeRegistros, { ...ROTO, metodo: 'barrido', registros: 4 }),
    ];
    for (const { estados, defectos } of vistas) {
      expect(defectos).toEqual([]);
      expect(estados).toHaveLength(1);
      expect(estados[0]?.vista.errores).toHaveLength(1);
    }
  });

  it('un programa sin funciones no tiene nada que enseñar', () => {
    const { estados, defectos } = revisarMotor(motorDeSsa, { fuente: '' });
    expect(defectos).toEqual([]);
    expect(motorDeSsa.piezas(estados[0] ?? motorDeSsa.iniciar({ fuente: '' }))).toEqual([]);
  });

  it('eligen `principal` si no se les dice otra, y si no está, la primera', () => {
    expect(elegirFuncion({ fuente: SUMA }).elegida?.funcion.nombre).toBe('principal');
    expect(elegirFuncion({ fuente: SUMA, funcion: 'suma' }).elegida?.funcion.nombre).toBe('suma');
    expect(elegirFuncion({ fuente: PROGRAMAS.REGLAS }).elegida?.funcion.nombre).toBe('gravedad');
  });
});
