import { describe, expect, it, vi } from 'vitest';
import { guionDeLaMesa } from '../comun/_pruebas/guion.ts';
import type { Operacion } from '../comun/camino.ts';
import {
  FORMATOS,
  MODOS,
  NOMBRES_DE_FORMATO,
  patronDeTexto,
  type Modo,
  type NombreDeFormato,
} from '../comun/flotante.ts';
import type { AccionDeFlotante, ConfiguracionDeFlotante, EstadoDeFlotante, Linea } from './estado.ts';
import { mesaDeFlotante } from './mesa.ts';
import { motorDeFlotante as motor } from './motor.ts';
import { lugarEnElHueco } from './piezas.ts';
import { avanzar, bitsDe } from './programa.ts';

// Las que recorren todas las escenas pasan de diez segundos en una máquina ocupada.
vi.setConfig({ testTimeout: 60_000 });

const cuenta = (operacion: Operacion, en = 's', a = 'a', b = 'b'): Linea => ({
  clase: 'cuenta',
  en,
  operacion,
  a,
  b,
});

const con = (
  a: string,
  operacion: Operacion,
  b: string,
  resto: Partial<ConfiguracionDeFlotante> = {},
): EstadoDeFlotante =>
  motor.iniciar({
    formato: 'binary32',
    modo: 'al-par',
    subnormales: true,
    porDentro: true,
    datos: [
      { nombre: 'a', texto: a },
      { nombre: 'b', texto: b },
    ],
    lineas: [cuenta(operacion)],
    ...resto,
  });

const hacer = (estado: EstadoDeFlotante, ...acciones: readonly AccionDeFlotante[]): EstadoDeFlotante =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

const PASO: AccionDeFlotante = { tipo: 'paso' };

function acabar(estado: EstadoDeFlotante): EstadoDeFlotante {
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual))
    actual = motor.reducir(actual, accion).estado;
  return actual;
}

const narracion = (estado: EstadoDeFlotante, accion: AccionDeFlotante): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

const pieza = (estado: EstadoDeFlotante, id: string): string => {
  const suya = motor.examinar(estado, id);
  return suya === null ? 'no existe' : suya.valor;
};

describe('el motor de la mesa `coma-flotante`', () => {
  it('ir etapa a etapa, línea a línea o de una vez deja los mismos bits y los mismos avisos', () => {
    for (const { configuracion } of mesaDeFlotante.escenarios) {
      const despacio = acabar(motor.iniciar(configuracion));
      const deUnaVez = acabar(motor.iniciar({ ...configuracion, porDentro: !configuracion.porDentro }));
      let porLineas = motor.iniciar(configuracion);
      for (const _ of configuracion.lineas) porLineas = hacer(porLineas, { tipo: 'terminar-linea' });
      expect(porLineas).toEqual(despacio);
      expect(deUnaVez.variables).toEqual(despacio.variables);
      expect(deUnaVez.avisos).toEqual(despacio.avisos);
      expect(deUnaVez.respuestas).toEqual(despacio.respuestas);
    }
  });

  it('terminar una línea cuenta solo cómo ha acabado', () => {
    const { sucesos, estado } = motor.reducir(con('0.1', 'sumar', '0.2'), { tipo: 'terminar-linea' });
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['guardada']);
    expect(estado.linea).toBe(1);
  });

  it('al acabar el programa no hay más pasos, y pedir otro no cambia nada', () => {
    const estado = acabar(con('0.1', 'sumar', '0.2'));
    expect(motor.siguiente(estado)).toBeNull();
    for (const accion of [PASO, { tipo: 'terminar-linea' }] as const) {
      expect(motor.reducir(estado, accion).estado).toBe(estado);
      expect(narracion(estado, accion)).toMatch(/^El programa ha terminado\. Cambia/u);
      expect(motor.describir(accion, estado)).toBe('El programa ha terminado');
    }
  });

  it('cambiar un número, un bit, la operación o el modo devuelve el programa al principio', () => {
    const inicio = con('0.1', 'sumar', '0.2');
    const estado = acabar(inicio);
    expect(hacer(estado, { tipo: 'reiniciar' })).toEqual(inicio);
    expect(hacer(estado, { tipo: 'escribir', nombre: 'a', texto: '1/3' })).toEqual(
      con('1/3', 'sumar', '0.2'),
    );
    expect(hacer(estado, { tipo: 'cambiar-operacion', linea: 0, operacion: 'dividir' })).toEqual(
      con('0.1', 'dividir', '0.2'),
    );
    expect(hacer(estado, { tipo: 'cambiar-modo', modo: 'hacia-cero' })).toEqual(
      con('0.1', 'sumar', '0.2', { modo: 'hacia-cero' }),
    );
    expect(hacer(estado, { tipo: 'cambiar-subnormales', subnormales: false })).toEqual(
      con('0.1', 'sumar', '0.2', { subnormales: false }),
    );
    const conSigno = hacer(estado, { tipo: 'alternar-bit', nombre: 'a', posicion: 31 });
    expect(bitsDe(conSigno, 'a')).toBe(0xbdcc_cccdn);
    expect(bitsDe(hacer(conSigno, { tipo: 'alternar-bit', nombre: 'a', posicion: 0 }), 'a')).toBe(
      0xbdcc_ccccn,
    );
  });

  it('lo que no se puede hacer se explica y no cambia nada', () => {
    const estado = con('0.1', 'sumar', '0.2', {
      lineas: [cuenta('sumar'), { clase: 'compara', a: 's', b: 'a' }],
    });
    const inutiles: readonly [AccionDeFlotante, string][] = [
      [{ tipo: 'escribir', nombre: 's', texto: '1' }, 'lo calcula una línea'],
      [{ tipo: 'escribir', nombre: 'a', texto: '  ' }, 'No hay ningún número escrito. Vale'],
      [
        { tipo: 'escribir', nombre: 'a', texto: '`hola`' },
        '`hola` no se puede leer como un número. Vale `0,1`, `1e-3`, `1/3`, `inf`, `NaN` o los bits en hexadecimal, como `0x8000 0000`.',
      ],
      [{ tipo: 'alternar-bit', nombre: 's', posicion: 0 }, 'Solo se pueden cambiar los bits'],
      [{ tipo: 'alternar-bit', nombre: 'a', posicion: 32 }, 'Los bits van del 0 al 31: no hay un bit 32.'],
      [{ tipo: 'alternar-bit', nombre: 'a', posicion: -1 }, 'no hay un bit -1'],
      [{ tipo: 'alternar-bit', nombre: 'a', posicion: 0.5 }, 'no hay un bit 0.5'],
      [{ tipo: 'cambiar-operacion', linea: 1, operacion: 'restar' }, 'no hay ninguna cuenta que cambiar'],
      [{ tipo: 'cambiar-operacion', linea: 7, operacion: 'restar' }, 'no hay ninguna cuenta que cambiar'],
    ];
    for (const [accion, motivo] of inutiles) {
      expect(motor.reducir(estado, accion).estado).toBe(estado);
      expect(narracion(estado, accion)).toContain(motivo);
    }
    const largo = narracion(estado, { tipo: 'escribir', nombre: 'a', texto: 'x'.repeat(90) });
    expect(largo).toContain(`\`${'x'.repeat(40)}\` no se puede`);
  });

  it('una variable que se vuelve a escribir deja de enseñar lo que ponía en el programa', () => {
    const contador = con('0', 'sumar', '1', { lineas: [cuenta('sumar', 'a')] });
    const cifras = (estado: EstadoDeFlotante): readonly string[] =>
      (motor.examinar(estado, 'var-a')?.cifras ?? []).map(({ nombre }) => nombre);
    expect(cifras(contador)).toContain('Se escribió');
    expect(cifras(acabar(contador))).not.toContain('Se escribió');
  });
});

describe('la regla con los números que existen', () => {
  it('no enseña dónde cae el resultado hasta que se ha operado, ni con cuál se queda hasta el final', () => {
    let estado = con('0.1', 'sumar', '0.2');
    const visto: string[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      estado = motor.reducir(estado, accion).estado;
      visto.push(
        `${pieza(estado, 'regla/abajo')} | ${pieza(estado, 'regla/arriba')} | ${pieza(estado, 'regla/elegido')}`,
      );
    }
    const sin = 'sin calcular';
    expect(visto).toEqual([
      `${sin} | ${sin} | ${sin}`,
      `${sin} | ${sin} | ${sin}`,
      `0,29999998 | 0,3 | ${sin}`,
      `0,29999998 | 0,3 | ${sin}`,
      `0,29999998 | 0,3 | ${sin}`,
      '0,29999998 | 0,3 | 0,3',
    ]);
  });

  it('dice en qué parte del hueco ha caído', () => {
    const lugar = (a: string, b: string): unknown => lugarEnElHueco(acabar(con(a, 'sumar', b)));
    expect(lugar('16777216', '1')).toEqual({ num: 1n, den: 2n });
    expect(lugar('16777216', '0.5')).toEqual({ num: 1n, den: 4n });
    expect(lugar('1', '1')).toBeNull();
    expect(lugar('NaN', '1')).toBeNull();
    expect(lugarEnElHueco(con('16777216', 'sumar', '1'))).toBeNull();
  });

  it('si cae justo en una marca lo dice, y entonces no hay hueco que medir', () => {
    const estado = acabar(con('1', 'sumar', '1'));
    expect(pieza(estado, 'regla')).toBe('cae justo en 2');
    expect(motor.examinar(estado, 'regla')?.cifras).toEqual([]);
    expect(motor.examinar(acabar(con('16777216', 'sumar', '1')), 'regla')?.cifras).toEqual([
      { nombre: 'Ancho del hueco', valor: '2', categoria: 'norma' },
    ]);
  });

  it('sin subnormales, entre el cero y el primer número normal no hay ninguna marca', () => {
    const resta = (a: string, b: string, subnormales: boolean): string =>
      pieza(acabar(con(a, 'restar', b, { subnormales })), 'regla');
    expect(resta('1.2e-38', '1.18e-38', true)).toBe('cae justo en 2 × 10⁻⁴⁰');
    expect(resta('1.2e-38', '1.18e-38', false)).toBe('cae entre 0 y 1,1754944 × 10⁻³⁸');
    expect(resta('1.18e-38', '1.2e-38', false)).toBe('cae entre −1,1754944 × 10⁻³⁸ y −0');
    expect(resta('2.3509887e-38', '1.17549435e-38', false)).toBe('cae justo en 1,1754944 × 10⁻³⁸');
  });
});

describe('las piezas', () => {
  it('los bits de cada campo, uno a uno, solo si se mira por dentro', () => {
    const dentro = con('0.1', 'sumar', '0.2');
    expect(pieza(dentro, 'var-a/exponente/bit-23')).toBe('1');
    expect(pieza(dentro, 'var-a/fraccion/bit-0')).toBe('1');
    expect(pieza(dentro, 'var-s/fraccion/bit-0')).toBe('sin calcular');
    for (const id of [
      'var-a/exponente/bit-22',
      'var-a/fraccion/bit-23',
      'var-a/signo/bit-31',
      'var-a/exponente/bit-31',
      'var-a/exponente/bit-023',
    ])
      expect(pieza(dentro, id), id).toBe('no existe');
    const fuera = con('0.1', 'sumar', '0.2', { porDentro: false });
    expect(pieza(fuera, 'var-a/exponente/bit-23')).toBe('no existe');
    expect(motor.examinar(fuera, 'var-a/exponente')?.partes).toEqual([]);
    expect(pieza(fuera, 'camino')).toBe('no existe');
    expect(motor.piezas(fuera)).not.toContain('camino');
  });

  it('no inventa piezas', () => {
    const estado = con('0.1', 'sumar', '0.2');
    const inventadas = [
      'var-zz',
      'var-',
      'var-a/otro',
      'programa/linea-0',
      'programa/linea-2',
      'programa/x',
      'regla/otra',
      'avisos/otro',
      'camino/otro',
      'camino/registro/otro',
      'censo',
      'censo/cero',
      'nada',
    ];
    for (const id of inventadas) expect(motor.examinar(estado, id), id).toBeNull();
    const recorre = con('0', 'sumar', '0', { lineas: [{ clase: 'siguiente', en: 'a', veces: 3 }] });
    for (const id of ['regla', 'regla/abajo', 'avisos', 'avisos/invalida', 'camino', 'censo/otra'])
      expect(motor.examinar(recorre, id), id).toBeNull();
    expect(motor.piezas(recorre)).toEqual(['programa', 'var-a', 'var-b', 'censo', 'formato']);
  });

  it('el recuento va sumando según se recorren los patrones', () => {
    const inicio = con('0x7f7ffffe', 'sumar', '0', { lineas: [{ clase: 'siguiente', en: 'a', veces: 3 }] });
    expect(pieza(inicio, 'censo/infinito')).toBe('0');
    expect(pieza(hacer(inicio, PASO), 'programa/linea-1')).toBe('`bits(a) + 1`: hecha 1 de 3 veces');
    const fin = acabar(inicio);
    expect([pieza(fin, 'censo/infinito'), pieza(fin, 'censo/nan'), pieza(fin, 'censo/cero')]).toEqual([
      '1',
      '1',
      '1',
    ]);
    expect(pieza(fin, 'censo')).toBe(
      '2\u202F139\u202F095\u202F042 de 4\u202F294\u202F967\u202F296 patrones vistos',
    );
    const vuelta = acabar(
      con('0xffffffff', 'sumar', '0', { lineas: [{ clase: 'siguiente', en: 'a', veces: 1 }] }),
    );
    expect(bitsDe(vuelta, 'a')).toBe(0n);
  });
});

describe('los invariantes', () => {
  /** Los números de los que no se cumplen. */
  const fallan = (estado: EstadoDeFlotante): readonly number[] =>
    motor.invariantes.flatMap(({ seCumple }, cual) => (seCumple(estado) ? [] : [cual]));

  it('se cumplen en todos los formatos y modos, con números de todas las clases', () => {
    const numeros = ['0', '-0', '1e-45', '1.1754944e-38', '0.1', '-3', '3.4028235e38', 'inf', 'NaN'];
    for (const formato of NOMBRES_DE_FORMATO)
      for (const modo of MODOS)
        for (const subnormales of [true, false])
          for (const operacion of ['sumar', 'restar', 'multiplicar', 'dividir'] as const)
            for (const a of numeros)
              for (const b of ['-0', '0.3', '1e-45', '3.4028235e38', '-inf']) {
                // Sin pasar por `reducir`, que además mira qué piezas cambian: son 7200 cuentas.
                const inicio = con(a, operacion, b, { formato, modo, subnormales, porDentro: false });
                const fin = avanzar(inicio)?.estado ?? inicio;
                expect(fallan(fin), `${a} ${operacion} ${b} en ${formato}, ${modo}`).toEqual([]);
              }
  });

  it('avisan si se guarda otro número: la otra marca, o una de fuera del hueco', () => {
    const estado = acabar(con('0.1', 'sumar', '0.2'));
    const guardando = (texto: string, de = estado): EstadoDeFlotante => ({
      ...de,
      variables: de.variables.map((una) =>
        una.nombre === 's' ? { ...una, patron: patronDeTexto(FORMATOS.binary32, texto) } : una,
      ),
    });
    expect(fallan(guardando('0.3'))).toEqual([]);
    expect(fallan(guardando('0.29999998'))).toEqual([1]);
    expect(fallan(guardando('0.5'))).toEqual([0, 1]);
    // El signo del cero no cuenta, y a medias todavía no se ha guardado nada.
    expect(fallan(guardando('-0', acabar(con('3', 'restar', '3'))))).toEqual([]);
    expect(fallan(guardando('0.5', hacer(con('0.1', 'sumar', '0.2'), PASO)))).toEqual([]);
  });

  it('el recuento solo se mira si el programa recorre los patrones, y entonces cuadra', () => {
    const recorre = con('0', 'sumar', '0', { lineas: [{ clase: 'siguiente', en: 'a', veces: 9 }] });
    expect(fallan(acabar(recorre))).toEqual([]);
    const fuera = { ...recorre, variables: recorre.variables.map((una) => ({ ...una, patron: 1n << 33n })) };
    expect(fallan(fuera)).toEqual([2]);
  });
});

describe('los números escritos dentro de una línea', () => {
  it('no se pueden cambiar en ninguna escena, y los demás datos sí', () => {
    const vistos = { fijos: 0, sueltos: 0 };
    const configuraciones = mesaDeFlotante.escenarios.flatMap(({ configuracion, comparar }) => [
      configuracion,
      ...(comparar === undefined ? [] : [comparar.configuracion]),
    ]);
    for (const configuracion of configuraciones) {
      const estado = motor.iniciar(configuracion);
      for (const { nombre } of configuracion.datos) {
        const fijo = /^[0-9]/u.test(nombre);
        vistos[fijo ? 'fijos' : 'sueltos'] += 1;
        const cambios: readonly AccionDeFlotante[] = [
          { tipo: 'escribir', nombre, texto: '5' },
          { tipo: 'alternar-bit', nombre, posicion: 0 },
        ];
        for (const cambio of cambios) {
          expect(hacer(estado, cambio) === estado, `${nombre} ${cambio.tipo}`).toBe(fijo);
          if (fijo) expect(narracion(estado, cambio)).toContain(`Ese ${nombre} está escrito en la línea`);
        }
      }
    }
    expect(vistos.fijos).toBeGreaterThan(5);
    expect(vistos.sueltos).toBeGreaterThan(20);
  });

  it('si hay otro número que cambiar, se dice cuál', () => {
    const uno = { lineas: [cuenta('sumar', 's', 'x', '1')], datos: [{ nombre: '1', texto: '1' }] };
    const cambio: AccionDeFlotante = { tipo: 'escribir', nombre: '1', texto: '5' };
    expect(narracion(con('0', 'sumar', '0', uno), cambio)).toBe(
      'Ese 1 está escrito en la línea y vale siempre lo mismo.',
    );
    const conEquis = { ...uno, datos: [...uno.datos, { nombre: 'x', texto: '7' }] };
    expect(narracion(con('0', 'sumar', '0', conEquis), cambio)).toBe(
      'Ese 1 está escrito en la línea y vale siempre lo mismo. Cambia `x`.',
    );
  });
});

describe('lo que se cuenta', () => {
  it('las escenas se leen de corrido', async () => {
    const mostrar = (id: string): boolean => !id.includes('/bit-') || /\/bit-(?:0|23|31|52)$/u.test(id);
    await expect(guionDeLaMesa(mesaDeFlotante, { mostrar })).toMatchFileSnapshot('./_pruebas/guion.txt');
  });

  it('un `NaN` que avisa no sale con los mismos bits, y se dice', () => {
    const final = acabar(con('0x7f80 0001', 'sumar', '1'));
    expect(bitsDe(final, 's')).toBe(0x7fc00001n);
    const separado = hacer(con('0x7f80 0001', 'sumar', '1'), PASO);
    expect(narracion(separado, PASO)).toContain(
      'El resultado lleva los bits del de `a`, con ese primer bit a 1.',
    );
    const callado = hacer(con('0x7fc0 0001', 'sumar', '1'), PASO);
    expect(narracion(callado, PASO)).toContain('con los mismos bits que el de `a`');
  });

  it('los ceros se cuentan con el signo con el que se suman', () => {
    const regla = (a: string, operacion: Operacion, b: string, modo: Modo = 'al-par'): string =>
      narracion(hacer(con(a, operacion, b, { modo }), PASO), PASO);
    expect(regla('-0', 'restar', '0')).toContain(
      'Restar es sumar el contrario: quedan −0 y −0, con el mismo signo, y se conserva.',
    );
    expect(regla('-0', 'restar', '-0')).toContain('quedan −0 y +0, con signos contrarios, y sale +0.');
    expect(regla('0', 'restar', '0', 'hacia-abajo')).toContain(
      'quedan +0 y −0, con signos contrarios, y sale −0, porque se redondea hacia −∞.',
    );
    expect(regla('0', 'sumar', '0')).toContain('Son +0 y +0, con el mismo signo, y se conserva.');
    expect(regla('0', 'restar', '5')).toContain('queda el otro, `b`, con el signo cambiado y sin redondear.');
    expect(regla('5', 'restar', '0')).toContain('queda el otro, `a`, sin redondear.');
    expect(regla('0', 'sumar', '5')).toContain('queda el otro, `b`, sin redondear.');
  });

  it('con los subnormales apagados no se redondea a la marca más cercana: se cambia por 0', () => {
    const examinado = (subnormales: boolean, id: string): string =>
      motor.examinar(acabar(con('2.3e-38', 'dividir', '2', { subnormales })), id)?.explicacion ?? '';
    expect(examinado(false, 'regla/elegido')).toMatch(/^Los subnormales están apagados.* se cambia por 0\./u);
    expect(examinado(true, 'regla/elegido')).toMatch(/^Se redondea al más cercano/u);
    expect(examinado(false, 'avisos/inexacta')).toContain('se ha cambiado por 0');
    expect(examinado(true, 'avisos/inexacta')).not.toContain('se ha cambiado por 0');
    expect(examinado(false, 'avisos/se-queda-corto')).toContain('se ha cambiado por 0');
    expect(examinado(false, 'avisos/invalida')).toBe(examinado(true, 'avisos/invalida'));
    // Un número normal se redondea como siempre, también con los subnormales apagados.
    const normal = acabar(con('1', 'dividir', '3', { subnormales: false }));
    expect(motor.examinar(normal, 'regla/elegido')?.explicacion).toMatch(/^Se redondea al más cercano/u);
  });

  it('lo que iba a ser subnormal puede acabar en el menor número normal, y se cuenta', () => {
    const contada = (a: string): string => {
      let estado = con(a, 'dividir', '2');
      const frases: string[] = [];
      for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
        frases.push(narracion(estado, accion));
        estado = motor.reducir(estado, accion).estado;
      }
      return frases.join(' ');
    };
    const sube = contada('0x00ff ffff');
    expect(sube).toContain('de momento es subnormal');
    expect(sube).toContain('Al redondear ha llegado al menor número normal, así que ya tiene un 1 delante.');
    expect(contada('0x00ff fffd')).not.toContain('ha llegado al menor número normal');
  });

  it('de un producto se dice si lo que sobra son ceros, y de un significando corrido si pierde algo', () => {
    const tras = (pasos: number, a: string, operacion: Operacion, b: string): string => {
      const estado = hacer(con(a, operacion, b), ...Array.from({ length: pasos }, () => PASO));
      return narracion(estado, PASO);
    };
    expect(tras(1, '2', 'multiplicar', '3')).toContain('caben 24. Los que sobran son ceros');
    expect(tras(1, '0.1', 'multiplicar', '0.1')).toContain('solo caben 24');
    // Con un subnormal el producto es corto y no sobra nada.
    expect(tras(1, '0x0000 0001', 'multiplicar', '1')).toContain('caben 24: ');
    expect(tras(1, '0x0000 0001', 'multiplicar', '0x0000 0001')).toContain(
      'ocupa 1 bit, y en `float` caben 24: ',
    );
    expect(tras(1, '16777216', 'sumar', '0.25')).toContain(
      'Solo tenía un bit a 1, y ha quedado en el último de los tres bits de más. No se ha perdido nada.',
    );
    expect(tras(1, '16777216', 'sumar', '0.125')).toContain('no queda ninguno de sus bits');
    expect(tras(1, '16777216', 'sumar', '0.375')).toContain('no queda ninguno de sus bits');
  });

  it('todas las reglas, todos los modos y todos los finales tienen sus palabras', async () => {
    const casos: readonly (readonly [string, Operacion, string, Partial<ConfiguracionDeFlotante>?])[] = [
      ['NaN', 'sumar', '1'],
      ['1', 'multiplicar', 'NaN'],
      ['0x7f80 0001', 'sumar', '1'],
      ['NaN', 'sumar', '0xff80 0001'],
      ['inf', 'restar', 'inf'],
      ['inf', 'sumar', '1'],
      ['1', 'restar', 'inf'],
      ['0', 'multiplicar', 'inf'],
      ['-2', 'multiplicar', 'inf'],
      ['-2', 'multiplicar', '0'],
      ['0', 'dividir', '0'],
      ['inf', 'dividir', 'inf'],
      ['1', 'dividir', '0'],
      ['inf', 'dividir', '2'],
      ['2', 'dividir', '-inf'],
      ['0', 'dividir', '-3'],
      ['0', 'sumar', '-0'],
      ['0', 'sumar', '-0', { modo: 'hacia-abajo' }],
      ['-0', 'restar', '0'],
      ['-0', 'restar', '-0'],
      ['5', 'restar', '0'],
      ['0', 'restar', '5'],
      ['3', 'restar', '3'],
      ['3', 'restar', '3', { modo: 'hacia-abajo' }],
      ['3', 'sumar', '-5'],
      ['3', 'restar', '-5'],
      ['1', 'sumar', '1e-30'],
      ['1', 'sumar', '1e-30', { modo: 'hacia-arriba' }],
      ['-1', 'restar', '1e-30', { modo: 'hacia-arriba' }],
      ['-1', 'restar', '1e-30', { modo: 'hacia-abajo' }],
      ['1', 'dividir', '3'],
      ['1', 'dividir', '3', { modo: 'hacia-cero' }],
      ['1', 'dividir', '4'],
      ['0.1', 'multiplicar', '0.1'],
      ['0x3fffffff', 'sumar', '0x33800000'],
      ['3e38', 'sumar', '3e38'],
      ['3e38', 'sumar', '3e38', { modo: 'hacia-cero' }],
      ['-3e38', 'sumar', '-3e38', { modo: 'hacia-arriba' }],
      ['1e-45', 'dividir', '2'],
      ['1e-45', 'dividir', '4', { modo: 'hacia-arriba' }],
      ['0x00ff ffff', 'dividir', '2'],
      ['-5', 'dividir', '3'],
      ['2', 'multiplicar', '3'],
      ['16777216', 'sumar', '0.25'],
      ['1e-38', 'multiplicar', '0.5'],
      ['1e-38', 'multiplicar', '0.5', { subnormales: false }],
      ['2e-38', 'dividir', '4', { subnormales: false }],
      ...(['ocho-bits', 'binary16', 'bfloat16', 'binary64'] satisfies NombreDeFormato[]).map(
        (formato) => ['0.1', 'multiplicar', '3', { formato }] as const,
      ),
    ];
    const lineas = casos.flatMap(([a, operacion, b, resto = {}]) => {
      const inicio = con(a, operacion, b, resto);
      const pasos: string[] = [];
      let estado = inicio;
      for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
        pasos.push(`  ${motor.describir(accion, estado)}`, `     ${narracion(estado, accion)}`);
        estado = motor.reducir(estado, accion).estado;
      }
      const mirar = [
        'var-s',
        'var-s/exponente',
        'var-s/fraccion',
        'camino/a',
        'camino/b',
        'camino/exponente',
        'camino/registro',
        'regla',
        'regla/exacto',
        'regla/elegido',
        'avisos',
        'formato',
      ];
      const piezas = mirar.map((id) => {
        const suya = motor.examinar(estado, id);
        const cifras = (suya?.cifras ?? []).map(({ nombre, valor }) => `; ${nombre}: ${valor}`).join('');
        return `    [${id}] ${suya?.valor ?? ''}. ${suya?.explicacion ?? ''}${cifras}`;
      });
      return [`## ${a} ${operacion} ${b} ${JSON.stringify(resto)}`, ...pasos, ...piezas];
    });
    await expect(lineas.join('\n')).toMatchFileSnapshot('./_pruebas/casos.txt');
  });

  it('las comparaciones, los cambios y las acciones', () => {
    const programa: Partial<ConfiguracionDeFlotante> = {
      lineas: [
        { clase: 'compara', a: 'a', b: 'b' },
        { clase: 'copia', en: 'a', de: 'b' },
      ],
    };
    const compara = (a: string, b: string, resto = {}): string =>
      narracion(con(a, 'sumar', b, { ...programa, ...resto }), PASO);
    expect(compara('0', '-0')).toBe(
      '`a == b` es cierto y vale 1. 0 y −0 tienen bits distintos, pero son el mismo número.',
    );
    expect(compara('0', '0')).toBe('`a == b` es cierto y vale 1: en los dos lados hay 0.');
    expect(compara('1', '2')).toBe('`a == b` es falso y vale 0: a un lado hay 1 y al otro, 2.');
    expect(compara('1', 'NaN')).toMatch(/^`a == b` es falso y vale 0\. `NaN` no es igual a ningún número/u);
    expect(compara('1e-45', '2e-45', { subnormales: false })).toBe(
      '`a == b` es cierto y vale 1: los subnormales están apagados, así que al comparar los dos cuentan como 0.',
    );
    expect(compara('1e-45', '1', { subnormales: false })).toBe(
      '`a == b` es falso y vale 0: a un lado hay 10⁻⁴⁵ y al otro, 1. Los subnormales están apagados, así que al comparar cuentan como 0.',
    );

    const estado = con('0.1', 'sumar', '0.2', programa);
    expect(narracion(estado, { tipo: 'escribir', nombre: 'a', texto: '0.5' })).toBe(
      'Ahora `a` guarda 0,5. El programa vuelve al principio.',
    );
    expect(narracion(estado, { tipo: 'escribir', nombre: 'a', texto: '0.3' })).toBe(
      'Ahora `a` guarda 0,3. El número escrito no está en la regla, y el más cercano se separa 1,19 × 10⁻⁸. El programa vuelve al principio.',
    );
    expect(narracion(estado, { tipo: 'escribir', nombre: 'a', texto: 'NaN' })).toBe(
      'Ahora `a` guarda `NaN`. El programa vuelve al principio.',
    );
    expect(narracion(con('1', 'sumar', '1'), { tipo: 'alternar-bit', nombre: 'a', posicion: 31 })).toBe(
      'Cambia el bit 31. Ahora `a` guarda −1. El programa vuelve al principio.',
    );
    const acciones: readonly [AccionDeFlotante, string][] = [
      [PASO, 'Comparar con `a == b`'],
      [{ tipo: 'terminar-linea' }, 'Acabar `a == b` de una vez'],
      [{ tipo: 'reiniciar' }, 'Volver al principio del programa'],
      [{ tipo: 'escribir', nombre: '`a`', texto: '1' }, 'Escribir otro número en `a`'],
      [{ tipo: 'alternar-bit', nombre: '`a`', posicion: 3 }, 'Cambiar el bit 3 de `a`'],
      [
        { tipo: 'cambiar-operacion', linea: 0, operacion: 'restar' },
        'Cambiar la operación de la línea 1: restar',
      ],
      [{ tipo: 'cambiar-modo', modo: 'hacia-abajo' }, 'Redondear hacia −∞'],
      [{ tipo: 'cambiar-subnormales', subnormales: true }, 'Encender los subnormales'],
      [{ tipo: 'cambiar-subnormales', subnormales: false }, 'Apagar los subnormales'],
    ];
    for (const [accion, texto] of acciones) expect(motor.describir(accion, estado)).toBe(texto);
    expect(motor.describir(PASO, hacer(estado, PASO))).toBe('Ejecutar `a = b`');
    expect(
      motor.describir(PASO, con('0', 'sumar', '0', { lineas: [{ clase: 'siguiente', en: 'a', veces: 2 }] })),
    ).toBe('Pasar al patrón siguiente de `a`');
    expect(narracion(estado, { tipo: 'reiniciar' })).toBe(
      'El programa vuelve al principio, con los mismos números.',
    );
    expect(narracion(estado, { tipo: 'cambiar-modo', modo: 'hacia-cero' })).toBe(
      'A partir de ahora se redondea hacia el cero. El programa vuelve al principio.',
    );
    expect(narracion(estado, { tipo: 'cambiar-subnormales', subnormales: false })).toBe(
      'Los subnormales quedan apagados: entran y salen como 0. El programa vuelve al principio.',
    );
    expect(
      narracion(con('1', 'sumar', '1'), { tipo: 'cambiar-operacion', linea: 0, operacion: 'multiplicar' }),
    ).toBe('La línea pasa a ser `s = a * b`. El programa vuelve al principio.');
  });

  it('si los dos números se escriben igual, lo dice', () => {
    expect(narracion(con('0.7', 'sumar', '0.1'), { tipo: 'terminar-linea' })).toBe(
      'Tras `s = a + b`, `s` se escribe 0,8, igual que sin redondear, pero lo que guarda lleva 1,19 × 10⁻⁸ de más.',
    );
    expect(narracion(con('1', 'sumar', '2'), { tipo: 'terminar-linea' })).toBe(
      'Tras `s = a + b`, `s` vale 3, lo mismo que sin redondear.',
    );
  });
});
