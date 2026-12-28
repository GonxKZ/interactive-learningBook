import { describe, expect, it } from 'vitest';
import { apuntar, cabe, CLASES } from './apunte.ts';
import type { Apunte, Clase } from './apunte.ts';
import { mesaDeEspecularYVolver } from './instrumento.ts';
import { gastado, motor, sinCompilar } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const hasta = (id: string, umbral?: number) => {
  const escena = mesaDeEspecularYVolver.escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay ninguna escena ${id}`);
  let estado = motor.iniciar({ ...escena.configuracion, umbral: umbral ?? escena.configuracion.umbral });
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ({ estado } = paso);
  }
  return { estado, textos };
};

const trasLlamar = (estado: Estado, ...clases: readonly Clase[]): Estado =>
  clases.reduce((antes, clase) => motor.reducir(antes, { tipo: 'llama', clase }).estado, estado);

describe('lo que se apunta', () => {
  // Lo mismo que escribe V8 en `ejemplos/lenguaje-e-implementacion/v8`, con sus nombres traducidos.
  it('se ensancha en el orden en que lo hace V8', () => {
    const vistos: Apunte[] = ['nada'];
    for (const clase of ['entero', 'decimal', 'texto'] as const)
      vistos.push(apuntar(vistos.at(-1) ?? 'nada', clase));
    expect(vistos).toEqual(['nada', 'enteros', 'números', 'cualquiera']);
  });

  it('un texto y un número ya no dejan suponer nada, en cualquier orden', () => {
    expect(apuntar('textos', 'entero')).toBe('cualquiera');
    expect(apuntar('enteros', 'texto')).toBe('cualquiera');
    expect(apuntar('números', 'texto')).toBe('cualquiera');
  });

  it('siempre cabe lo que se acaba de ver, y lo de antes no se pierde', () => {
    for (const apunte of ['nada', 'enteros', 'números', 'textos', 'cualquiera'] as const)
      for (const clase of CLASES) {
        const despues = apuntar(apunte, clase);
        expect(cabe(clase, despues)).toBe(true);
        for (const otra of CLASES) if (cabe(otra, apunte)) expect(cabe(otra, despues)).toBe(true);
      }
  });
});

describe('las historias', () => {
  it('con enteros solo, se compila una vez y se amortiza', () => {
    const { estado } = hasta('solo-enteros');
    expect([estado.compilaciones, estado.vueltas, gastado(estado), sinCompilar(estado)]).toEqual([
      1, 0, 132, 200,
    ]);
  });

  // La misma historia que `otra-vez.js`: el segundo código llama a la rutina general.
  it('un texto tira el código, y el que se hace después vale para todo', () => {
    const { estado, textos } = hasta('llega-un-texto');
    expect(estado.codigo).toBe('cualquiera');
    expect([estado.compilaciones, estado.vueltas, gastado(estado)]).toEqual([2, 1, 268]);
    expect(textos.filter((texto) => texto.includes('falla la comprobación'))).toEqual([
      "Con `suma('a', 'b')` falla la comprobación. El código se tira y la llamada la hace el intérprete, que ahora tiene apuntado que ha visto números y textos.",
    ]);
  });

  it('recuerda quién hizo cada llamada, y lo que se llevaba gastado al acabarla', () => {
    const { historia } = hasta('llega-un-texto').estado;
    expect(historia.map(({ como }) => como)).toEqual([
      ...Array.from({ length: 4 }, () => 'interpreta'),
      ...Array.from({ length: 4 }, () => 'con-guardas'),
      'vuelve',
      ...Array.from({ length: 3 }, () => 'interpreta'),
      ...Array.from({ length: 8 }, () => 'general'),
    ]);
    expect(historia.flatMap(({ compila }, lugar) => (compila ? [lugar + 1] : []))).toEqual([4, 12]);
    // Compilar se paga en la llamada que llega al número, y volver, en la que no cabe.
    expect(historia.map((una) => una.gastado).slice(2, 13)).toEqual([
      30, 100, 102, 104, 106, 108, 138, 148, 158, 228, 233,
    ]);
    expect(historia[8]).toEqual({
      clase: 'texto',
      como: 'vuelve',
      suponia: 'enteros',
      compila: false,
      gastado: 138,
    });
  });

  it('en un programa corto sale perdiendo', () => {
    const { estado } = hasta('acaba-pronto');
    expect([gastado(estado), sinCompilar(estado)]).toEqual([102, 50]);
  });

  it('el umbral que menos gasta es el primero que espera al decimal', () => {
    const gastos = Array.from({ length: 12 }, (_, lugar) =>
      gastado(hasta('elige-el-umbral', lugar + 1).estado),
    );
    expect(gastos.indexOf(Math.min(...gastos)) + 1).toBe(4);
    expect(gastos.slice(0, 5)).toEqual([204, 220, 236, 140, 148]);
  });
});

describe('con el lector', () => {
  const inicio = motor.iniciar({ cola: [], umbral: 2 });

  it('hace las llamadas que se le piden aunque no quede cola', () => {
    expect(motor.siguiente(inicio)).toBeNull();
    expect(motor.reducir(inicio, { tipo: 'sigue' }).estado).toEqual(inicio);
    expect(trasLlamar(inicio, 'texto', 'texto').codigo).toBe('textos');
  });

  it('el código de números sirve para enteros y decimales', () => {
    const numeros = trasLlamar(inicio, 'decimal', 'entero');
    expect(trasLlamar(numeros, 'entero', 'decimal')).toMatchObject({
      codigo: 'números',
      vueltas: 0,
      conGuardas: 2,
    });
    expect(trasLlamar(numeros, 'texto')).toMatchObject({ codigo: null, vueltas: 1, contador: 1 });
  });

  it('con umbral uno se compila después de cada vuelta atrás', () => {
    const accion: Accion = { tipo: 'llama', clase: 'texto' };
    const { estado, sucesos } = motor.reducir(
      trasLlamar(motor.iniciar({ cola: [], umbral: 1 }), 'entero'),
      accion,
    );
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['vuelve', 'compila']);
    expect(estado).toMatchObject({ codigo: 'cualquiera', compilaciones: 2 });
  });

  it('enseña la salida solo si hay algo que comprobar', () => {
    const estado = trasLlamar(inicio, 'entero', 'entero');
    expect(motor.examinar(estado, 'codigo/salida')?.relaciones[0]?.hacia).toBe('interprete');
    expect(motor.examinar(trasLlamar(estado, 'texto', 'entero'), 'codigo/salida')).toBeNull();
    expect(motor.examinar(inicio, 'codigo/supuesto')).toBeNull();
    expect(motor.examinar(inicio, 'nada')).toBeNull();
  });

  it('con números y textos mezclados, la ficha cuenta por qué caben los decimales', () => {
    const explica = (...clases: readonly Clase[]) =>
      motor.examinar(trasLlamar(inicio, ...clases), 'interprete/apunte')?.explicacion;
    expect(explica('entero', 'texto')).toContain('los decimales caben aunque no haya pasado ninguno');
    expect(explica('entero')).not.toContain('decimales');
  });
});

describe('los invariantes notan un estado estropeado', () => {
  const bueno = trasLlamar(motor.iniciar({ cola: [], umbral: 2 }), 'entero', 'entero');
  const rotos: readonly Estado[] = [
    { ...bueno, hechas: 9 },
    { ...bueno, apunte: 'cualquiera' },
    { ...bueno, vueltas: 1 },
    { ...bueno, contador: 2 },
    { ...bueno, historia: [] },
  ];
  it.each(motor.invariantes.map((uno, lugar) => [uno.nombre, uno, rotos[lugar] ?? bueno] as const))(
    '%s',
    (_, { seCumple }, roto) => {
      expect(seCumple(bueno)).toBe(true);
      expect(seCumple(roto)).toBe(false);
    },
  );
});
