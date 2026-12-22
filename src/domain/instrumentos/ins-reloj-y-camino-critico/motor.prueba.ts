import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelReloj } from './instrumento.ts';
import { motor, periodoMinimo } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

/** Un periodo por número y otro más, para que el registro enseñe el último. Ni un paso antes ni uno después. */
function alFinal(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  const pasos = configuracion.periodo * (configuracion.lista.length + 1);
  for (let i = 0; i < pasos; i += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null)
      throw new Error(`La lista se ha acabado en el paso ${i}, y tenía que durar ${pasos}`);
    ({ estado } = motor.reducir(estado, accion));
  }
  expect(motor.siguiente(estado)).toBeNull();
  return estado;
}

const guardados = (cifras: number, periodo: number, lista: readonly number[]): readonly (number | null)[] =>
  alFinal({ cifras, periodo, lista }).guardados;

describe('un acumulador hecho de NAND', () => {
  it('va guardando las sumas parciales si el reloj le deja tiempo', () => {
    expect(guardados(4, 16, [5, 3, 1, 4, 2])).toEqual([5, 8, 9, 13, 15]);
    expect(guardados(8, 24, [200, 55, 1])).toEqual([200, 255, 0]);
  });

  it('guarda una suma a medias si el reloj va demasiado rápido', () => {
    expect(guardados(4, 8, [5, 3, 1, 4, 2])).toEqual([5, 7, 14, 11, 13]);
    expect(guardados(8, 15, [255, 1])).toEqual([255, 224]);
  });

  it('con sumas sin acarreos aguanta un reloj que con acarreos falla', () => {
    expect(guardados(4, 8, [2, 4, 1, 8])).toEqual([2, 6, 7, 15]);
  });

  it('no da por guardado un registro que sigue oscilando cuando llega el flanco siguiente', () => {
    expect(guardados(4, 14, [7, 2, 7])).toEqual([7, 9, null]);
  });

  it('cuenta lo que hay que esperar: tres pasos del registro, los de la suma y dos de antelación', () => {
    expect(periodoMinimo(4)).toBe(15);
    expect(periodoMinimo(8)).toBe(23);
  });

  it('con el periodo mínimo acierta, y con dos pasos menos ya hay listas que fallan', () => {
    for (let caso = 0; caso < 4096; caso += 41) {
      const lista = [caso % 16, Math.floor(caso / 16) % 16, Math.floor(caso / 256)];
      const total = lista.reduce((suma, dato) => suma + dato, 0) % 16;
      expect(guardados(4, periodoMinimo(4), lista).at(-1)).toBe(total);
    }
    expect(guardados(4, periodoMinimo(4) - 2, [7, 2, 7]).at(-1)).toBe(8);
    expect(guardados(4, periodoMinimo(4) - 2, [7, 1, 7]).at(-1)).toBe(15);
  });
});

describe('lo que se ve por el camino', () => {
  it('el botón de ir al flanco da los pasos que falten y se para en él', () => {
    const inicial = motor.iniciar({ cifras: 4, periodo: 16, lista: [5, 3] });
    const { estado } = motor.reducir(inicial, { tipo: 'hasta-el-flanco' });
    expect(estado.paso).toBe(16);
    expect(estado.guardados).toEqual([]);
    expect(motor.reducir(estado, { tipo: 'hasta-el-flanco' }).estado.guardados).toEqual([5]);
  });

  it('dice cuántos pasos lleva quieta la suma cuando llega el flanco', () => {
    let estado = motor.iniciar({ cifras: 4, periodo: 16, lista: [5, 3] });
    ({ estado } = motor.reducir(estado, { tipo: 'hasta-el-flanco' }));
    const margen = motor
      .examinar(estado, 'sumador')
      ?.cifras?.find(({ nombre }) => nombre === 'pasos sin cambiar');
    expect(Number(margen?.valor)).toBeGreaterThan(2);
  });

  it('cuando acaba la lista no queda nada que hacer', () => {
    const fin = alFinal({ cifras: 4, periodo: 16, lista: [5, 3] });
    expect(motor.reducir(fin, { tipo: 'paso' })).toEqual({
      estado: fin,
      sucesos: [{ tipo: 'lista-acabada' }],
    });
  });
});

const APURADO: Configuracion = { cifras: 4, periodo: 14, lista: [7, 2, 7] };

/** Lo que se cuenta al ir de flanco en flanco. */
function deFlancoEnFlanco(configuracion: Configuracion, cuantos: number) {
  let estado = motor.iniciar(configuracion);
  const cuentos = Array.from({ length: cuantos }).flatMap(() => {
    const transicion = motor.reducir(estado, { tipo: 'hasta-el-flanco' });
    ({ estado } = transicion);
    return transicion.sucesos.map((suceso) => motor.narrar(suceso));
  });
  return { estado, cuentos };
}

const COPIA = 'Sube el reloj, y el registro copia lo que hay en la salida del sumador.';

describe('lo que cuenta en cada flanco', () => {
  it('dice qué había quedado, si era lo correcto y qué piezas han cambiado', () => {
    const { cuentos } = deFlancoEnFlanco(APURADO, 4);
    expect(cuentos.map(({ texto }) => texto)).toEqual([
      `La salida del sumador vale 7. ${COPIA}`,
      `La salida del sumador vale 9. En el registro había quedado 7, la suma correcta. ${COPIA}`,
      `La salida del sumador vale 0. En el registro había quedado 9, la suma correcta. ${COPIA}`,
      `La salida del sumador vale 8. El registro no ha llegado a decidirse: alguna de sus cifras todavía está cambiando. ${COPIA}`,
    ]);
    expect(cuentos[0]?.piezas).toEqual([
      'reloj',
      'dato',
      'sumador',
      'sumador/cifra-0',
      'sumador/cifra-1',
      'sumador/cifra-2',
    ]);
  });

  it('dice cuánto tendría que haber quedado cuando la suma está mal', () => {
    const { cuentos } = deFlancoEnFlanco({ cifras: 4, periodo: 8, lista: [5, 3, 1] }, 3);
    expect(cuentos[2]?.texto).toContain('En el registro había quedado 7, y tendría que ser 8.');
  });

  it('entre flanco y flanco cuenta solo la bajada del reloj', () => {
    let { estado } = deFlancoEnFlanco(APURADO, 1);
    const cuentos = Array.from({ length: 8 }).map(() => {
      const transicion = motor.reducir(estado, { tipo: 'paso' });
      ({ estado } = transicion);
      return transicion.sucesos.map((suceso) => motor.narrar(suceso))[0];
    });
    expect(cuentos.map((cuento) => cuento?.texto)).toEqual([
      'La salida del sumador vale 7.',
      'La salida del sumador vale 7.',
      'La salida del sumador vale 7.',
      'La salida del sumador vale 2.',
      'La salida del sumador vale 2.',
      'La salida del sumador vale 7.',
      'La salida del sumador vale 1. Baja el reloj, y el registro no cambia.',
      'La salida del sumador vale 9.',
    ]);
    expect(cuentos[1]?.piezas).toEqual([
      'sumador',
      'registro',
      'registro/cifra-0',
      'registro/cifra-1',
      'registro/cifra-2',
    ]);
  });

  it('el botón dice cuántos pasos quedan', () => {
    const faltan = (pasos: number): string => {
      let estado = motor.iniciar(APURADO);
      for (let i = 0; i < pasos; i += 1) ({ estado } = motor.reducir(estado, { tipo: 'paso' }));
      return motor.describir({ tipo: 'hasta-el-flanco' }, estado);
    };
    expect([faltan(0), faltan(12), faltan(13), faltan(14)]).toEqual([
      'Pasan 14 pasos, hasta el flanco',
      'Pasan 2 pasos, hasta el flanco',
      'Pasa 1 paso, hasta el flanco',
      'Pasan 14 pasos, hasta el flanco',
    ]);
    expect(motor.describir({ tipo: 'paso' }, motor.iniciar(APURADO))).toBe('Pasa el tiempo de una puerta');
  });
});

describe('lo que se lee en cada pieza', () => {
  const inicial = motor.iniciar(APURADO);
  const { estado: fin } = deFlancoEnFlanco(APURADO, 4);

  it('el reloj y el dato', () => {
    expect(motor.examinar(inicial, 'reloj')).toMatchObject({
      valor: 'abajo',
      termino: 'reloj',
      cifras: [{ nombre: 'periodo', valor: '14 pasos' }],
      relaciones: [{ hacia: 'registro', explicacion: 'Su subida es el momento de copiar.' }],
    });
    expect(motor.examinar(fin, 'reloj')?.valor).toBe('arriba');
    expect(motor.examinar(inicial, 'dato')).toMatchObject({
      valor: '7',
      explicacion: 'La lista es 7, 2, 7. En cada flanco se pone el siguiente.',
      relaciones: [{ hacia: 'sumador' }],
    });
  });

  it('el registro cuenta lo que ha guardado y lo que tendría que haber guardado', () => {
    expect(motor.examinar(inicial, 'registro')).toMatchObject({
      valor: '0',
      explicacion: 'Todavía no ha terminado de guardar ninguna suma.',
      termino: 'registro',
      partes: ['registro/cifra-0', 'registro/cifra-1', 'registro/cifra-2', 'registro/cifra-3'],
      relaciones: [{ hacia: 'sumador' }],
    });
    expect(motor.examinar(fin, 'registro')?.explicacion).toBe(
      'Ha guardado 7, 9, algo sin decidir. Con tiempo de sobra tendría que haber acabado en 0.',
    );
  });

  it('el sumador dice cuánto lleva sin cambiar', () => {
    const { estado } = deFlancoEnFlanco(APURADO, 1);
    expect(motor.examinar(estado, 'sumador')).toMatchObject({
      valor: '7',
      cifras: [{ nombre: 'pasos sin cambiar', valor: '10' }],
      relaciones: [{ hacia: 'registro' }],
    });
  });

  it('cada cifra del sumador tiene su resultado, su acarreo y a quién se lo pasa', () => {
    expect(motor.examinar(inicial, 'sumador/cifra-0')).toMatchObject({
      padre: 'sumador',
      explicacion: 'Son nueve NAND. A esta cifra no le entra ningún acarreo.',
      relaciones: [
        { hacia: 'registro/cifra-0' },
        { hacia: 'sumador/cifra-1', explicacion: 'Le pasa su acarreo.' },
      ],
    });
    expect(motor.examinar(inicial, 'sumador/cifra-3')).toMatchObject({
      explicacion: 'Son nueve NAND. No puede terminar hasta que la cifra anterior decide si se lleva una.',
      relaciones: [{ hacia: 'registro/cifra-3' }],
    });
    // 7 + 2: la segunda cifra suma 1 + 1, deja un 0 y se lleva una.
    const { estado } = deFlancoEnFlanco(APURADO, 2);
    const cifras = [0, 1, 2, 3].map((i) => motor.examinar(estado, `sumador/cifra-${i}`)?.valor);
    expect(cifras).toEqual(['1, y se lleva 0', '0, y se lleva 1', '0, y se lleva 1', '1, y se lleva 0']);
  });

  it('cada biestable del registro guarda una cifra', () => {
    const { estado } = deFlancoEnFlanco(APURADO, 2);
    expect(motor.examinar(estado, 'registro/cifra-2')).toMatchObject({
      padre: 'registro',
      nombre: 'Biestable de la cifra 2',
      valor: '1',
      explicacion: 'Guarda la cifra que vale 4. Dentro hay dos latches de cuatro NAND.',
      termino: 'biestable',
      relaciones: [{ hacia: 'sumador/cifra-2' }],
    });
    expect(motor.examinar(estado, 'registro/cifra-3')?.valor).toBe('0');
    expect(motor.examinar(estado, 'registro/cifra-4')).toBeNull();
  });
});

describe('las comprobaciones que vigilan el motor', () => {
  const [buenaSuma, registroQuieto] = motor.invariantes;

  it('la suma correcta solo se exige desde el periodo mínimo', () => {
    const conPeriodo = (periodo: number): boolean | undefined =>
      buenaSuma?.exigible?.(motor.iniciar({ cifras: 4, periodo, lista: [0] }));
    expect([conPeriodo(14), conPeriodo(15), conPeriodo(16)]).toEqual([false, true, true]);
    expect(buenaSuma?.seCumple(alFinal({ cifras: 4, periodo: 16, lista: [5, 3] }))).toBe(true);
    expect(buenaSuma?.seCumple(alFinal({ cifras: 4, periodo: 8, lista: [5, 3] }))).toBe(false);
  });

  it('un registro que cambiara con el reloj abajo se vería', () => {
    const quieto = motor.iniciar({ cifras: 4, periodo: 40, lista: [0] });
    expect(registroQuieto?.seCumple(quieto)).toBe(true);
    // Con el reloj arriba el segundo latch está abierto, y ahí sí puede moverse.
    const arriba = deFlancoEnFlanco({ cifras: 4, periodo: 16, lista: [5, 3] }, 1).estado;
    expect(arriba.bits['reloj']).toBe(1);
    expect(registroQuieto?.seCumple(arriba)).toBe(true);
  });
});

describe('las escenas contestan lo que cuenta el capítulo', () => {
  it.each([
    ['cinco-numeros', '13'],
    ['ocho-cifras', '224'],
    ['sin-acarreos', 'Bien'],
    ['casi-siempre', 'Solo la primera'],
  ])('%s: %s', (id, esperada) => {
    const escena = mesaDelReloj.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(
      respuesta?.clase === 'respondida' ? escena?.prediccion?.opciones[respuesta.opcion] : respuesta,
    ).toBe(esperada);
  });
});
