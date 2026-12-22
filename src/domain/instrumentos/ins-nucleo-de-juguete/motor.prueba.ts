import { describe, expect, test } from 'vitest';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDelNucleo } from './instrumento.ts';
import { cuales, dentro, leFaltan, motor, terminado } from './motor.ts';
import type { Configuracion, Estado, Fase } from './motor.ts';
import { cadenasDeSumas, dosLecturas } from './programas.ts';
import type { Instruccion } from './programas.ts';

const holgado: Configuracion = {
  programa: [],
  ancho: 8,
  ventana: 100,
  unidades: { suma: 8, multiplicacion: 8, lectura: 8 },
  retiro: 100,
};

const ciclo = { tipo: 'ciclo' } as const;

function historia(cambio: Partial<Configuracion>): readonly Estado[] {
  const estados = [motor.iniciar({ ...holgado, ...cambio })];
  for (let i = 0; i < 1000; i++) {
    const estado = estados.at(-1);
    if (estado === undefined || motor.siguiente(estado) === null) break;
    estados.push(motor.reducir(estado, ciclo).estado);
  }
  return estados;
}

const ciclos = (cambio: Partial<Configuracion>): number => historia(cambio).at(-1)?.ciclo ?? 0;

function enCiclo(cambio: Partial<Configuracion>, cual: number): Estado {
  const estado = historia(cambio)[cual];
  if (estado === undefined) throw new Error(`La historia no llega al ciclo ${cual}`);
  return estado;
}

const fases = ({ instrucciones }: Estado): readonly Fase[] => instrucciones.map(({ fase }) => fase);

const texto = (cambio: Partial<Configuracion>, cual: number): string => {
  const [suceso] = motor.reducir(enCiclo(cambio, cual - 1), ciclo).sucesos;
  return suceso === undefined ? '' : motor.narrar(suceso).texto;
};

const producto = (usa: readonly number[]): Instruccion => ({
  texto: 'imul rax, rsi',
  clase: 'multiplicacion',
  usa,
  tarda: 3,
});

describe('una suma sola', () => {
  const una = { programa: cadenasDeSumas(1, 1) };

  test('entra, empieza, acaba y se retira, una cosa por ciclo', () => {
    expect(historia(una).map((estado) => fases(estado)[0])).toEqual([
      'fuera',
      'espera',
      'en-marcha',
      'hecha',
      'retirada',
    ]);
  });

  test('y cada paso se cuenta', () => {
    expect([1, 2, 3, 4].map((cual) => texto(una, cual))).toEqual([
      'Ciclo 1: entra la 1.',
      'Ciclo 2: empieza la 1.',
      'Ciclo 3: acaba la 1.',
      'Ciclo 4: se retira la 1.',
    ]);
  });

  test('después ya no pasa nada, y el estado no cambia', () => {
    const final = enCiclo(una, 4);
    const { estado, sucesos } = motor.reducir(final, ciclo);
    expect(terminado(final)).toBe(true);
    expect(motor.siguiente(final)).toBeNull();
    expect(estado).toBe(final);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Ya se han retirado todas. No va a cambiar nada más.',
    ]);
  });
});

describe('lo que pone el límite', () => {
  /** Los tres ciclos que se tarda en entrar, en dejar el último resultado y en retirarlo. */
  const FIJOS = 3;

  test('en una cadena, los datos: una suma por ciclo aunque sobren unidades', () => {
    expect(ciclos({ programa: cadenasDeSumas(1, 16) })).toBe(16 + FIJOS);
  });

  test('con dos cadenas se tarda la mitad', () => {
    expect(ciclos({ programa: cadenasDeSumas(2, 16) })).toBe(8 + FIJOS);
  });

  test('con ocho cadenas y cuatro unidades, las unidades', () => {
    const unidades = { ...holgado.unidades, suma: 4 };
    expect(ciclos({ programa: cadenasDeSumas(8, 32), unidades })).toBe(8 + FIJOS);
    expect(ciclos({ programa: cadenasDeSumas(4, 32), unidades })).toBe(8 + FIJOS);
  });

  test('con poca entrada, la entrada', () => {
    expect(ciclos({ programa: cadenasDeSumas(8, 32), ancho: 2 })).toBe(16 + FIJOS);
  });

  test('con poco retiro, el retiro', () => {
    expect(ciclos({ programa: cadenasDeSumas(8, 32), retiro: 1 })).toBe(32 + FIJOS);
  });

  test('una unidad segmentada empieza una multiplicación por ciclo', () => {
    const programa = [producto([]), producto([]), producto([])];
    const unidades = { ...holgado.unidades, multiplicacion: 1 };
    expect(fases(enCiclo({ programa, unidades }, 4))).toEqual(['en-marcha', 'en-marcha', 'en-marcha']);
    expect(ciclos({ programa, unidades })).toBe(3 + 2 + FIJOS);
  });

  test('y encadenadas, cada una espera los tres ciclos de la anterior', () => {
    expect(ciclos({ programa: [producto([]), producto([0]), producto([1])] })).toBe(9 + FIJOS);
  });
});

describe('fuera de orden', () => {
  const programa: readonly Instruccion[] = [
    { texto: 'mov rax, [rdi]', clase: 'lectura', usa: [], tarda: 10 },
    { texto: 'add rax, 1', clase: 'suma', usa: [0], tarda: 1 },
    { texto: 'imul rcx, rsi', clase: 'multiplicacion', usa: [], tarda: 3 },
    { texto: 'add rdx, rcx', clase: 'suma', usa: [2], tarda: 1 },
  ];

  test('las que no dependen de la lectura terminan antes que la que va delante', () => {
    expect(fases(enCiclo({ programa }, 6))).toEqual(['en-marcha', 'espera', 'hecha', 'hecha']);
  });

  test('y no se retiran hasta que se retira ella', () => {
    expect(fases(enCiclo({ programa }, 12))).toEqual(['hecha', 'en-marcha', 'hecha', 'hecha']);
    expect(fases(enCiclo({ programa }, 13))).toEqual(['retirada', 'hecha', 'hecha', 'hecha']);
    expect(fases(enCiclo({ programa }, 14))).toEqual(['retirada', 'retirada', 'retirada', 'retirada']);
  });

  test('se sabe a quién espera cada una', () => {
    const estado = enCiclo({ programa }, 2);
    expect([0, 1, 2, 3].map((lugar) => leFaltan(estado, lugar))).toEqual([[], [0], [], [2]]);
    expect(leFaltan(estado, 9)).toEqual([]);
  });
});

describe('la ventana', () => {
  const programa = dosLecturas(12, 40);

  test('con catorce sitios las dos lecturas se esperan a la vez, y con trece, no', () => {
    const con = (ventana: number) => ciclos({ programa, ventana, ancho: 4, retiro: 8 });
    expect(con(14)).toBeLessThan(50);
    expect(con(13)).toBeGreaterThan(80);
    expect(con(15)).toBe(con(14));
    expect(con(100)).toBe(con(14));
  });

  test('llena de instrucciones terminadas, no entra ninguna más', () => {
    const cambio = { programa, ventana: 8, ancho: 4 };
    const estado = enCiclo(cambio, 6);
    expect(dentro(estado)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(fases(estado).slice(0, 9)).toEqual(['en-marcha', ...Array<Fase>(7).fill('hecha'), 'fuera']);
    expect(texto(cambio, 6)).toBe(
      'Ciclo 6: no se mueve ninguna. La siguiente no cabe, porque la ventana está llena.',
    );
    expect(motor.examinar(estado, 'ventana')).toMatchObject({
      valor: '8 de 8',
      explicacion: 'Esperan un dato 0, se han quedado sin unidad 0 y han terminado sin retirarse 7.',
    });
  });

  test('si lo que falta es ancho, no se habla de la ventana', () => {
    expect(texto({ programa, ancho: 4 }, 1)).toBe('Ciclo 1: entran de la 1 a la 4.');
    expect(texto({ programa, ancho: 4, ventana: 8 }, 2)).toBe(
      'Ciclo 2: empiezan de la 1 a la 4; entran de la 5 a la 8.',
    );
    expect(texto({ programa, ancho: 4, ventana: 7 }, 2)).toBe(
      'Ciclo 2: empiezan de la 1 a la 4; entran de la 5 a la 7. La siguiente no cabe, porque la ventana está llena.',
    );
  });
});

describe('cada pieza dice cómo está', () => {
  const unidades = { ...holgado.unidades, suma: 2 };
  const cambio = { programa: cadenasDeSumas(4, 8), unidades };
  const mirar = (cual: number, id: string) => motor.examinar(enCiclo(cambio, cual), id);

  test('una instrucción, en cada fase', () => {
    expect(mirar(0, 'instruccion/3')).toMatchObject({
      padre: 'por-entrar',
      nombre: '3: `add rdx, rsi`',
      valor: 'sin entrar',
      explicacion: 'Todavía no ha entrado en la ventana, así que el núcleo no sabe que existe.',
    });
    expect(mirar(1, 'instruccion/1')).toMatchObject({
      padre: 'ventana',
      valor: 'espera',
      explicacion: 'Tiene sus datos y podrá empezar en el próximo ciclo si hay una unidad libre.',
      relaciones: [],
    });
    expect(mirar(2, 'instruccion/1')).toMatchObject({
      valor: 'en marcha',
      explicacion: 'Su resultado estará listo en el ciclo 3.',
      relaciones: [{ tipo: 'necesita', hacia: 'unidades/suma' }],
    });
    expect(mirar(3, 'instruccion/1')).toMatchObject({
      padre: 'ventana',
      valor: 'hecha, sin retirar',
      explicacion:
        'Ha terminado y sigue ocupando su sitio en la ventana, hasta que se retiren todas las de delante.',
      relaciones: [],
    });
    expect(mirar(4, 'instruccion/1')).toMatchObject({
      padre: 'retiradas',
      valor: 'retirada',
      explicacion: 'Es definitiva. Ha dejado su sitio en la ventana a otra.',
    });
  });

  test('la que se queda sin unidad se distingue de la que espera un dato', () => {
    expect(mirar(2, 'instruccion/3')).toMatchObject({
      explicacion: 'Tiene sus datos, pero en este ciclo no quedaba ninguna unidad para ella.',
      relaciones: [{ tipo: 'necesita', hacia: 'unidades/suma' }],
    });
    expect(mirar(2, 'instruccion/5')).toMatchObject({
      explicacion: 'Espera el resultado de la 1.',
      relaciones: [{ tipo: 'espera', hacia: 'instruccion/1' }],
    });
    expect(texto(cambio, 2)).toBe('Ciclo 2: empiezan la 1 y la 2; se quedan sin unidad la 3 y la 4.');
  });

  test('los grupos llevan la cuenta', () => {
    expect(mirar(0, 'por-entrar')).toMatchObject({ valor: '8' });
    expect(mirar(2, 'ventana')).toMatchObject({
      valor: '8 de 100',
      explicacion: 'Esperan un dato 4, se han quedado sin unidad 2 y han terminado sin retirarse 0.',
    });
    expect(mirar(2, 'unidades')).toMatchObject({ valor: '18 en total' });
    expect(mirar(2, 'unidades/suma')).toMatchObject({ valor: '2, con 2 en marcha', padre: 'unidades' });
    expect(mirar(2, 'unidades/lectura')).toMatchObject({ valor: '8, con 0 en marcha' });
    expect(mirar(4, 'retiradas')).toMatchObject({ valor: '2 de 8' });
  });

  test('lo que no existe no se puede examinar', () => {
    for (const id of ['nada', 'instruccion/99', 'unidades/raices', 'otra/suma'])
      expect(mirar(2, id)).toBeNull();
  });

  test('un ciclo señala las piezas que cambian y ninguna más', () => {
    const [suceso] = motor.reducir(enCiclo(cambio, 1), ciclo).sucesos;
    if (suceso === undefined) throw new Error('No ha pasado nada');
    const { piezas = [] } = motor.narrar(suceso);
    expect(piezas).toContain('instruccion/1');
    expect(piezas).toContain('unidades/suma');
    expect(piezas).not.toContain('unidades/lectura');
    expect(piezas).not.toContain('instruccion/5');
    expect(piezas).not.toContain('retiradas');
  });
});

test('las instrucciones se nombran seguidas, si lo son', () => {
  expect(cuales([])).toBe('');
  expect(cuales([4])).toBe('la 5');
  expect(cuales([4, 5])).toBe('la 5 y la 6');
  expect(cuales([4, 5, 6])).toBe('de la 5 a la 7');
  expect(cuales([1, 4, 6])).toBe('la 2, la 5 y la 7');
});

describe('los invariantes notan un estado estropeado', () => {
  const sano = enCiclo({ programa: cadenasDeSumas(1, 4), ventana: 3 }, 3);
  const incumplidos = (estado: Estado) =>
    motor.invariantes.flatMap(({ nombre, seCumple }) => (seCumple(estado) ? [] : [nombre]));
  const con = (lugar: number, fase: Fase): Estado => ({
    ...sano,
    instrucciones: sano.instrucciones.map((cada, i) => (i === lugar ? { ...cada, fase } : cada)),
  });

  test('sin tocar, se cumplen los tres', () => {
    expect(incumplidos(sano)).toEqual([]);
  });

  test('una de más dentro, una retirada antes de tiempo o una que se adelanta a sus datos', () => {
    expect(incumplidos({ ...sano, ventana: 2 })).toEqual([
      'nunca hay dentro más instrucciones que sitios en la ventana',
    ]);
    expect(incumplidos(con(0, 'fuera'))).toContain('se entra y se retira en el orden del programa');
    expect(incumplidos(con(2, 'retirada'))).toContain('se entra y se retira en el orden del programa');
    expect(incumplidos(con(2, 'en-marcha'))).toEqual([
      'ninguna empieza antes de tener los resultados que usa',
    ]);
  });
});

describe('las escenas', () => {
  const { escenarios } = mesaDelNucleo;

  function preguntar(cambiar: (final: Final<Estado>) => Final<Estado> = (final) => final) {
    const escena = escenarios.find(({ id }) => id === 'cuatro-cadenas');
    if (escena?.comparar === undefined || escena.prediccion?.segun !== 'las-dos-historias')
      throw new Error('La escena no compara dos historias');
    const acabar = (configuracion: Configuracion): Final<Estado> => {
      const estado = historia(configuracion).at(-1) ?? motor.iniciar(configuracion);
      return { estado, terminada: terminado(estado) };
    };
    const finales = [acabar(escena.configuracion), cambiar(acabar(escena.comparar.configuracion))] as const;
    const { opciones, correcta, explicacion } = escena.prediccion;
    return { finales, opcion: opciones[correcta(finales)], explicacion: explicacion(finales) };
  }

  test('con la mitad de unidades se tarda casi el doble', () => {
    const { finales, opcion, explicacion } = preguntar();
    expect(finales.map(({ estado }) => estado.ciclo)).toEqual([13, 23]);
    expect(opcion).toBe('Entre la mitad más y el doble');
    expect(explicacion).toContain('acaba en el ciclo 13, y con dos, en el 23.');
  });

  test.each([
    [13, 'Lo mismo'],
    [14, 'Más, pero menos de la mitad más'],
    [19, 'Más, pero menos de la mitad más'],
    [20, 'Entre la mitad más y el doble'],
  ])('si la segunda acabara en el ciclo %i, contestaría «%s»', (cicloFinal, opcion) => {
    expect(preguntar((final) => ({ ...final, estado: { ...final.estado, ciclo: cicloFinal } })).opcion).toBe(
      opcion,
    );
  });

  test('en la ventana justa hacen falta catorce sitios, y empieza con ocho', () => {
    const escena = escenarios.find(({ id }) => id === 'la-ventana-justa');
    if (escena === undefined) throw new Error('No está la escena');
    const con = (ventana: number) => ciclos({ ...escena.configuracion, ventana });
    const tamanos = Array.from({ length: 20 }, (_, i) => i + 8);
    expect(tamanos.find((tamano) => con(tamano) === con(100))).toBe(14);
    expect(escena.configuracion.ventana).toBe(8);
  });
});
