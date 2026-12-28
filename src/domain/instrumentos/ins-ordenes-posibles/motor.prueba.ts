import { describe, expect, it } from 'vitest';
import type { Configuracion, Estado } from './estado.ts';
import { mesaDeOrdenes } from './instrumento.ts';
import { motor } from './motor.ts';

const DOS: Configuracion = { expresion: 'dos-incrementos', edicion: 'cpp17' };
const evaluar = (cual: string) => ({ tipo: 'evaluar', cual }) as const;

const tras = (configuracion: Configuracion, ...cuales: readonly string[]): Estado =>
  cuales.reduce((estado, cual) => motor.reducir(estado, evaluar(cual)).estado, motor.iniciar(configuracion));

function solo(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const pueden = (estado: Estado): readonly string[] =>
  (motor.alternativas?.(estado) ?? []).map(({ cual }) => cual);

describe('qué puede ir ahora', () => {
  it('al empezar, cualquiera de los dos argumentos', () => {
    expect(pueden(motor.iniciar(DOS))).toEqual(['sube-1', 'sube-2']);
  });

  it('desde C++17, con un argumento a medias solo se puede acabar', () => {
    expect(pueden(tras(DOS, 'sube-2'))).toEqual(['pasa-2']);
    expect(pueden(tras({ ...DOS, edicion: 'cpp14' }, 'sube-2'))).toEqual(['sube-1', 'pasa-2']);
  });

  it('después de una excepción, nada', () => {
    const estado = tras({ expresion: 'dos-recursos', edicion: 'cpp14' }, 'pedir', 'g');
    expect(pueden(estado)).toEqual([]);
    expect(motor.siguiente(estado)).toBeNull();
  });
});

describe('una evaluación', () => {
  it('cambia las variables y dice qué ha cambiado', () => {
    const { estado, sucesos } = motor.reducir(motor.iniciar(DOS), evaluar('sube-1'));
    expect(estado.variables).toEqual({ i: 2 });
    expect(sucesos).toEqual([
      {
        tipo: 'evaluada',
        expresion: 'dos-incrementos',
        cual: 'sube-1',
        valor: null,
        cambios: [{ variable: 'i', antes: 1, despues: 2 }],
        salida: null,
      },
    ]);
  });

  it('se queda con el valor de ese momento', () => {
    const estado = tras({ ...DOS, edicion: 'cpp14' }, 'sube-1', 'pasa-1', 'sube-2', 'pasa-2');
    expect(estado.valores).toEqual({ 'pasa-1': 2, 'pasa-2': 3 });
  });

  it('la última dice lo que ha salido', () => {
    const { sucesos } = motor.reducir(tras(DOS, 'sube-2', 'pasa-2', 'sube-1', 'pasa-1'), evaluar('ver'));
    expect(sucesos).toMatchObject([{ tipo: 'evaluada', cual: 'ver', salida: '3 2' }]);
  });
});

describe('lo que no procede', () => {
  it('si le falta algo, no cambia nada y dice qué', () => {
    const estado = motor.iniciar(DOS);
    expect(motor.reducir(estado, evaluar('ver'))).toEqual({
      estado,
      sucesos: [{ tipo: 'espera', expresion: 'dos-incrementos', cual: 'ver', a: ['pasa-1', 'pasa-2'] }],
    });
  });

  it('con otro argumento a medias, tiene que esperar a que acabe', () => {
    const estado = tras(DOS, 'sube-1');
    expect(motor.reducir(estado, evaluar('sube-2')).sucesos).toEqual([
      { tipo: 'espera', expresion: 'dos-incrementos', cual: 'sube-2', a: ['pasa-1'] },
    ]);
  });

  it('una que ya está hecha no se repite', () => {
    const estado = tras(DOS, 'sube-1');
    expect(motor.reducir(estado, evaluar('sube-1'))).toEqual({
      estado,
      sucesos: [{ tipo: 'ya-hecha', expresion: 'dos-incrementos', cual: 'sube-1' }],
    });
  });

  it('cuando se ha acabado, o si no es de esta línea, lo dice', () => {
    const estado = solo(DOS);
    expect(motor.reducir(estado, evaluar('ver')).sucesos).toEqual([{ tipo: 'acabada' }]);
    expect(motor.reducir(motor.iniciar(DOS), evaluar('premio')).sucesos).toEqual([{ tipo: 'no-esta' }]);
  });
});

describe('si nadie elige', () => {
  it.each([
    ['dos-incrementos', 'cpp17', '2 3'],
    ['dos-incrementos', 'cpp14', '3 3'],
    ['dos-recursos', 'cpp17', 'no se pierde nada'],
    ['dos-recursos', 'cpp14', 'se pierde el A'],
    ['puntos', 'cpp17', '110'],
    ['casilla', 'cpp17', '{0: 0}'],
    ['casilla', 'cpp14', '{0: 1}'],
    ['tres-llamadas', 'cpp17', 'a b c = 14'],
    ['suma-clase', 'cpp17', 'a b'],
    ['asigna-numeros', 'cpp17', 'b a'],
  ] as const)('%s con %s da %s', (expresion, edicion, salida) => {
    const estado = solo({ expresion, edicion });
    expect(motor.examinar(estado, 'salida')?.valor).toBe(salida);
  });
});

describe('los invariantes', () => {
  const [enOrden, sinMezclar, sinChoques] = motor.invariantes;

  it('nota una evaluación hecha antes que la que esperaba', () => {
    const roto: Estado = { ...motor.iniciar(DOS), hechas: ['pasa-1', 'sube-1'] };
    expect(enOrden?.seCumple(roto)).toBe(false);
    expect(enOrden?.seCumple(solo(DOS))).toBe(true);
  });

  it('nota dos argumentos mezclados', () => {
    const mezclado: Estado = { ...motor.iniciar(DOS), hechas: ['sube-1', 'sube-2', 'pasa-1'] };
    expect(sinMezclar?.seCumple(mezclado)).toBe(false);
    expect(sinMezclar?.seCumple(solo(DOS))).toBe(true);
  });

  it('en C++14 los dos incrementos se pisan', () => {
    expect(sinChoques?.seCumple(motor.iniciar(DOS))).toBe(true);
    expect(sinChoques?.seCumple(motor.iniciar({ ...DOS, edicion: 'cpp14' }))).toBe(false);
  });
});

describe('lo que se lee', () => {
  const relato = (configuracion: Configuracion, ...cuales: readonly string[]): string => {
    const [ultima = ''] = cuales.slice(-1);
    const { sucesos } = motor.reducir(tras(configuracion, ...cuales.slice(0, -1)), evaluar(ultima));
    return sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
  };

  it('dice qué cambia, qué da y qué sale', () => {
    expect(relato(DOS, 'sube-1')).toBe('Se suma 1 a `i` en el primer argumento. Ahora `i` pasa de 1 a 2.');
    expect(relato(DOS, 'sube-1', 'pasa-1')).toBe('Se copia `i` en el primer parámetro. Da 2.');
    expect(relato({ expresion: 'casilla', edicion: 'cpp17' }, 'contar', 'crear')).toBe(
      'Se busca la casilla 0, y como no está, se crea. Ahora las casillas de `m` pasan de 0 a 1.',
    );
    expect(relato({ expresion: 'dos-recursos', edicion: 'cpp14' }, 'pedir', 'g')).toBe(
      'Se llama a `g`, que lanza una excepción. Sale «se pierde el A».',
    );
  });

  it('a quien se adelanta le dice qué falta', () => {
    expect(relato(DOS, 'ver')).toBe(
      'Eso todavía no puede ir. Antes hay que copiar `i` en el primer parámetro y copiar `i` en el segundo parámetro.',
    );
    expect(relato(DOS, 'sube-1', 'sube-2')).toBe(
      'Eso todavía no puede ir. Antes hay que copiar `i` en el primer parámetro.',
    );
  });

  it('lo que se puede encontrar no se dice hasta el final', () => {
    const antes = motor.examinar(motor.iniciar(DOS), 'salida');
    expect(antes?.valor).toBe('todavía nada');
    expect(antes?.cifras ?? []).toEqual([]);
    const despues = motor.examinar(solo(DOS), 'salida');
    expect(despues?.valor).toBe('2 3');
    expect(despues?.cifras?.map(({ nombre, valor }) => [nombre, valor])).toEqual([
      ['GCC 15.2', '3 3'],
      ['Clang 21.1', '2 3'],
    ]);
  });
});

describe('las preguntas', () => {
  it('son todas distintas, y la escena para probar no lleva', () => {
    const conPregunta = mesaDeOrdenes.escenarios.filter(({ prediccion }) => prediccion !== undefined);
    expect(new Set(conPregunta.map(({ prediccion }) => prediccion?.pregunta)).size).toBe(conPregunta.length);
    expect(mesaDeOrdenes.escenarios.filter((escena) => !conPregunta.includes(escena))).toMatchObject([
      { id: 'dos-llamadas' },
    ]);
  });
});
