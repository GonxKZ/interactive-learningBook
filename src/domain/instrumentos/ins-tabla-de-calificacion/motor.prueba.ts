import { describe, expect, it } from 'vitest';
import type { Configuracion, Estado, Linea, Tipo } from './estado.ts';
import { TIPOS } from './estado.ts';
import { mesaDeLaTabla } from './instrumento.ts';
import { motor } from './motor.ts';
import { compila, veredicto } from './reglas.ts';

const HUECO: Configuracion = { de: 'abierto', a: 'letra', lenguaje: 'cpp' };
const linea = (cual: Linea) => ({ tipo: 'ejecutar', cual }) as const;
const tras = (configuracion: Configuracion, ...cuales: readonly Linea[]): Estado =>
  cuales.reduce((estado, cual) => motor.reducir(estado, linea(cual)).estado, motor.iniciar(configuracion));

function entera(configuracion: Configuracion): {
  readonly estado: Estado;
  readonly relato: readonly string[];
} {
  let estado = motor.iniciar(configuracion);
  const relato: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    relato.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, relato };
}

/** Todo lo que se puede llegar a romper con las líneas que compilan, en cualquier orden. */
function loQueSeRompe(de: Tipo, a: Tipo): ReadonlySet<string> {
  const rotas = new Set<string>();
  const seguir = (estado: Estado): void => {
    if (estado.rota !== null) rotas.add(estado.rota);
    for (const accion of motor.alternativas?.(estado) ?? []) seguir(motor.reducir(estado, accion).estado);
  };
  seguir(motor.iniciar({ de, a, lenguaje: 'cpp' }));
  return rotas;
}

describe('el hueco', () => {
  it('en dos líneas que compilan se cambia una constante', () => {
    const { estado, relato } = entera(HUECO);
    expect(estado.rota).toBe('otra');
    expect(relato).toEqual([
      'No compila. Aquí se obliga con un molde, para ver qué evitaba.',
      '`q` cree que `p` es un `char const*`, y guarda en él la dirección de `fija`. Compila.',
      '`p` es un `char*`, así que se puede escribir por él. Lo que ha cambiado es `fija`, que era constante.',
    ]);
  });

  it('con el puntero de en medio cerrado, la segunda línea ya no compila', () => {
    const { estado } = entera({ ...HUECO, a: 'cerrado' });
    expect(estado.rota).toBeNull();
    expect(motor.reducir(tras({ ...HUECO, a: 'cerrado' }, 'convertir'), linea('mover-p')).sucesos).toEqual([
      { tipo: 'no-compila', cual: 'mover-p', de: 'abierto', a: 'cerrado' },
    ]);
  });

  it('la norma prohíbe justo las conversiones con las que se puede cambiar una constante', () => {
    for (const de of TIPOS) {
      for (const a of TIPOS) {
        expect(loQueSeRompe(de, a).size > 0, `${de} -> ${a}`).toBe(!compila(veredicto(de, a, 'cpp')));
      }
    }
  });
});

describe('perder un `const`', () => {
  it('si es el de la letra, se cambia la letra, y si es el de en medio, el puntero', () => {
    expect(entera({ ...HUECO, de: 'letra', a: 'abierto' }).estado.rota).toBe('letra');
    expect(entera({ ...HUECO, de: 'medio', a: 'abierto' }).estado.rota).toBe('p');
  });
});

describe('las líneas', () => {
  it('antes de convertir no hay nada que hacer con `q`, y después de romper algo se acaba', () => {
    const inicio = motor.iniciar(HUECO);
    expect(motor.alternativas?.(inicio)).toEqual([linea('convertir')]);
    expect(motor.reducir(inicio, linea('mover-p')).sucesos).toEqual([{ tipo: 'falta-q', cual: 'mover-p' }]);
    const roto = tras(HUECO, 'convertir', 'mover-p', 'escribir-por-p');
    expect(motor.alternativas?.(roto)).toEqual([]);
    expect(motor.reducir(roto, linea('mover-p')).sucesos).toEqual([{ tipo: 'acabada' }]);
  });

  it('cada una se ejecuta una vez', () => {
    const estado = tras(HUECO, 'convertir');
    expect(motor.reducir(estado, linea('convertir'))).toEqual({
      estado,
      sucesos: [{ tipo: 'ya-hecha', cual: 'convertir' }],
    });
  });
});

describe('las casillas', () => {
  it('dicen si compila y por qué', () => {
    const estado = motor.iniciar(HUECO);
    expect(motor.examinar(estado, 'tabla/abierto-letra')?.valor).toBe('no compila, deja un hueco');
    expect(motor.examinar(estado, 'tabla/abierto-medio')?.valor).toBe('compila');
    expect(motor.examinar(estado, 'tabla')?.partes).toHaveLength(16);
  });
});

describe('las preguntas', () => {
  it('son todas distintas', () => {
    const preguntas = mesaDeLaTabla.escenarios.flatMap(({ prediccion }) => prediccion?.pregunta ?? []);
    expect(new Set(preguntas).size).toBe(preguntas.length);
  });
});
