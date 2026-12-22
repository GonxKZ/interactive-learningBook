import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { guionDeLaHistoria, guionDeLaMesa } from '../comun/_pruebas/guion.ts';
import { mascara, type Signo } from '../comun/bits.ts';
import { OPERACIONES_DE_ENTEROS, type OperacionDeEnteros } from './cuenta.ts';
import type { AccionDeEnteros, ConfiguracionDeEnteros, EstadoDeEnteros } from './estado.ts';
import type { AnchuraC } from './lenguaje.ts';
import { mesaDeEnteros } from './mesa.ts';
import { motorDeEnteros as motor } from './motor.ts';
import { ruedaDe } from './piezas.ts';

const con = (
  operacion: OperacionDeEnteros,
  a: bigint,
  b: bigint,
  anchura: AnchuraC = 8,
  signo: Signo = 'con-signo',
  hasta?: AnchuraC,
): ConfiguracionDeEnteros => ({
  operacion,
  a,
  b,
  anchura,
  signoA: signo,
  signoB: signo,
  ...(hasta === undefined ? {} : { hasta }),
});

const hacer = (estado: EstadoDeEnteros, ...acciones: readonly AccionDeEnteros[]): EstadoDeEnteros =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

const terminar = (configuracion: ConfiguracionDeEnteros): EstadoDeEnteros =>
  hacer(motor.iniciar(configuracion), { tipo: 'completar' });

const narracion = (estado: EstadoDeEnteros, accion: AccionDeEnteros): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('el motor de la mesa `enteros`', () => {
  it('deja en el estado lo mismo tanto si se va paso a paso como si se termina de golpe', () => {
    for (const operacion of OPERACIONES_DE_ENTEROS) {
      const inicio = motor.iniciar(con(operacion, 0x9234n, 0x0003n, 16));
      let despacio = inicio;
      for (let accion = motor.siguiente(despacio); accion !== null; accion = motor.siguiente(despacio)) {
        despacio = motor.reducir(despacio, accion).estado;
      }
      expect(hacer(inicio, { tipo: 'completar' }), operacion).toEqual(despacio);
    }
  });

  it('al ensanchar o recortar sin decir a cuántos bits, elige la anchura más corriente', () => {
    const destino = (operacion: OperacionDeEnteros, anchura: AnchuraC): AnchuraC =>
      motor.iniciar(con(operacion, 0n, 0n, anchura)).anchuraResultado;
    expect(([8, 16, 32] as const).map((anchura) => destino('movsx', anchura))).toEqual([32, 32, 64]);
    expect(([16, 32, 64] as const).map((anchura) => destino('truncar', anchura))).toEqual([8, 8, 32]);
  });

  it('una configuración imposible no hace nada con A', () => {
    const estado = terminar(con('movsx', 0x12n, 0xffn, 64));
    expect(estado.final?.resultado).toBe(0x12n);
    expect(terminar(con('truncar', 0x12n, 0xffn, 8)).final?.resultado).toBe(0x12n);
    expect(terminar(con('movzx', 0x12n, 0xffn, 32, 'sin-signo', 16)).final?.resultado).toBe(0x12n);
  });

  it('conserva las banderas de la cuenta anterior hasta que otra las cambia', () => {
    const trasSumar = terminar(con('add', 0xffn, 1n));
    expect(trasSumar.banderas).toEqual({ cf: 1, of: 0, sf: 0, zf: 1 });
    const trasInvertir = hacer(
      trasSumar,
      { tipo: 'cambiar-operacion', operacion: 'not' },
      { tipo: 'completar' },
    );
    expect(trasInvertir.banderas).toEqual(trasSumar.banderas);
    const conOtroBit = hacer(trasSumar, { tipo: 'alternar-bit', operando: 'a', posicion: 0 });
    expect(conOtroBit.a).toBe(0xfen);
    expect(conOtroBit.banderas).toEqual(trasSumar.banderas);
  });

  it('volver a empezar deja la cuenta como estaba, también las banderas', () => {
    const inicio = motor.iniciar(con('add', 0xffn, 1n));
    expect(hacer(inicio, { tipo: 'completar' }, { tipo: 'reiniciar' })).toEqual(inicio);
  });

  it('cambiar el tipo de C no mueve la cuenta, y cambia lo que dice C', () => {
    const a = terminar(con('cmp', 0xffff_ffffn, 0n, 32));
    const b = hacer(a, { tipo: 'cambiar-signo', operando: 'b', signo: 'sin-signo' });
    expect([b.signoA, b.signoB]).toEqual(['con-signo', 'sin-signo']);
    expect(b.final).toBe(a.final);
    expect(b.banderas).toBe(a.banderas);
    expect([a.veredicto.valor, b.veredicto.valor]).toEqual([1n, 0n]);
    expect(hacer(b, { tipo: 'cambiar-signo', operando: 'a', signo: 'sin-signo' }).signoA).toBe('sin-signo');
  });

  it('un bit que no existe, un texto que no es un número o una anchura imposible no cambian nada', () => {
    const estado = motor.iniciar(con('add', 1n, 1n));
    const inutiles: readonly [AccionDeEnteros, string][] = [
      [{ tipo: 'alternar-bit', operando: 'a', posicion: 8 }, 'Los bits van del 0 al 7: no hay un bit 8.'],
      [{ tipo: 'alternar-bit', operando: 'b', posicion: -1 }, 'no hay un bit -1'],
      [{ tipo: 'alternar-bit', operando: 'b', posicion: 1.5 }, 'no hay un bit 1.5'],
      [{ tipo: 'escribir', operando: 'a', texto: '  ' }, 'No hay ningún número escrito.'],
      [{ tipo: 'escribir', operando: 'a', texto: '`hola`' }, '`hola` no es un número entero.'],
      [{ tipo: 'cambiar-operacion', operacion: 'movsx', hasta: 8 }, 'MOVSX ensancha, y A ya tiene 8 bits.'],
      [
        { tipo: 'cambiar-operacion', operacion: 'truncar' },
        'A tiene 8 bits y no se puede recortar a tantos.',
      ],
    ];
    for (const [accion, motivo] of inutiles) {
      const transicion = motor.reducir(estado, accion);
      expect(transicion.estado).toBe(estado);
      expect(narracion(estado, accion)).toContain(motivo);
    }
    const acabada = hacer(estado, { tipo: 'completar' });
    const terminadas: readonly [AccionDeEnteros, string][] = [
      [{ tipo: 'paso' }, 'La cuenta ya ha terminado. Cambia un bit o elige otra operación para hacer otra.'],
      [{ tipo: 'completar' }, 'La cuenta ya ha terminado: no quedan pasos.'],
    ];
    for (const [accion, motivo] of terminadas) {
      expect(motor.reducir(acabada, accion).estado).toBe(acabada);
      expect(narracion(acabada, accion)).toBe(motivo);
    }
    expect(motor.describir({ tipo: 'paso' }, acabada)).toBe('Seguir con una cuenta que ya ha terminado');
  });

  it('avisa si el número escrito no cabe, y acepta tanto 255 como −128 en 8 bits', () => {
    const estado = motor.iniciar(con('add', 1n, 1n));
    const escribir = (texto: string): AccionDeEnteros => ({ tipo: 'escribir', operando: 'b', texto });
    expect(hacer(estado, escribir('300')).b).toBe(44n);
    expect(narracion(estado, escribir('300'))).toBe(
      '300 no cabe en 8 bits. Se guardan los de abajo, `0x2c`, y B vale 44, con signo o sin él.',
    );
    expect(narracion(estado, escribir('255'))).toBe('B es `0xff` y vale 255 sin signo y −1 con signo.');
    expect(narracion(estado, escribir('-128'))).toBe('B es `0x80` y vale 128 sin signo y −128 con signo.');
    expect(narracion(estado, escribir('-129'))).toContain('no cabe');
  });

  it('solo NEG, NOT y las que ensanchan o recortan operan con un único número', () => {
    const conUno = OPERACIONES_DE_ENTEROS.filter(
      (operacion) => !motor.piezas(motor.iniciar(con(operacion, 1n, 1n, 16))).includes('operando-b'),
    );
    expect([...conUno].sort()).toEqual(['movsx', 'movzx', 'neg', 'not', 'truncar']);
  });

  it('cuenta por qué se queda sin moverse: seis bits de la cuenta con 64 y cinco con los demás', () => {
    const paso: AccionDeEnteros = { tipo: 'paso' };
    const texto = (anchura: AnchuraC, b: bigint): string =>
      narracion(motor.iniciar(con('shl', 1n, b, anchura)), paso);
    expect(texto(64, 64n)).toContain(
      'En B hay un 64, pero el procesador solo mira sus seis bits de abajo, que valen 0. No se mueve nada.',
    );
    expect(texto(32, 32n)).toContain(
      'En B hay un 32, pero el procesador solo mira sus cinco bits de abajo, que valen 0. No se mueve nada.',
    );
    expect(texto(32, 0n)).toContain('En B hay un 0. No se mueve nada.');
  });

  it('si B pide más posiciones de las que se mueven, lo dice al empezar y no lo repite', () => {
    const recorte = 'En B hay un 34, pero el procesador solo mira sus cinco bits de abajo, que valen 2.';
    const inicio = motor.iniciar(con('shl', 1n, 34n, 32));
    expect(motor.examinar(inicio, 'cuenta')?.explicacion).toContain(recorte);
    expect(narracion(inicio, { tipo: 'paso' })).toContain(`${recorte} Posición 1 de 2`);
    expect(narracion(hacer(inicio, { tipo: 'paso' }), { tipo: 'paso' })).not.toContain('En B hay');
    const entera = motor.iniciar(con('shl', 1n, 34n, 64));
    expect(motor.examinar(entera, 'cuenta')?.explicacion).not.toContain('En B hay');
    expect(narracion(entera, { tipo: 'paso' })).not.toContain('En B hay');
  });

  it('dice antes de darlo qué paso toca al dividir y al desplazar', () => {
    const toca = (operacion: OperacionDeEnteros, a: bigint, b: bigint): string =>
      motor.describir({ tipo: 'paso' }, motor.iniciar(con(operacion, a, b)));
    expect(toca('idiv', 5n, 0n)).toBe('Dividir entre cero');
    expect(toca('idiv', 0xf9n, 2n)).toBe('Quitar los signos antes de dividir');
    expect(toca('idiv', 0n, 5n)).toBe('Bajar el bit 7 de A');
    expect(toca('shl', 1n, 0n)).toBe('Desplazar cero posiciones');
  });

  it('sumar cero con cero no es negativo', () => {
    const contar = (operacion: OperacionDeEnteros, a: bigint, b: bigint): string =>
      narracion(motor.iniciar(con(operacion, a, b)), { tipo: 'completar' });
    expect(contar('add', 0n, 0n)).toContain('porque sin signo la cuenta es 0, que cabe');
    expect(contar('sub', 0n, 1n)).toContain('porque sin signo el resultado sería negativo');
  });

  it('quita los acentos graves de lo que se escribe, también en medio', () => {
    const estado = motor.iniciar(con('add', 1n, 1n));
    const escribir: AccionDeEnteros = { tipo: 'escribir', operando: 'a', texto: ' `1`2` ' };
    expect(motor.describir(escribir, estado)).toBe('Escribir `12` en A');
  });

  it('quien opera con un solo número no tiene operando B', () => {
    const estado = motor.iniciar(con('neg', 1n, 1n));
    expect(motor.piezas(estado)).not.toContain('operando-b');
    expect(motor.examinar(estado, 'operando-b')).toBeNull();
    expect(motor.examinar(estado, 'operando-b/bit-0')).toBeNull();
  });

  it('no inventa piezas', () => {
    const estado = motor.iniciar(con('add', 1n, 1n));
    for (const id of [
      'nada',
      'operando-a/bit-8',
      'operando-a/bit-x',
      'operando-a/bit-01',
      'resultado/bit-8',
      'otra-mitad',
      'otra-mitad/bit-0',
      'cuenta/producto',
      'rueda/otra',
      'banderas/pf',
      'lenguaje/algo',
    ]) {
      expect(motor.examinar(estado, id), id).toBeNull();
    }
  });
});

describe('lo que dice C', () => {
  const explicacion = (configuracion: ConfiguracionDeEnteros): string =>
    motor.iniciar(configuracion).veredicto.explicacion;

  it('avisa si la instrucción y los tipos leen números distintos', () => {
    const aviso = 'No están haciendo la misma cuenta.';
    expect(explicacion(con('div', 0xf9n, 2n, 8, 'con-signo'))).toContain(`DIV lee estos bits sin signo`);
    expect(explicacion(con('idiv', 5n, 0xffn, 8, 'sin-signo'))).toContain('IDIV lee estos bits con signo');
    expect(explicacion(con('div', 0x79n, 2n, 8, 'con-signo'))).not.toContain(aviso);
    // De un desplazamiento solo importa el signo de lo que se mueve.
    expect(explicacion(con('shr', 5n, 0xffn, 8, 'con-signo'))).not.toContain(aviso);
    expect(explicacion(con('shr', 0xffn, 1n, 8, 'con-signo'))).toContain(aviso);
    expect(explicacion(con('add', 0xffn, 1n, 8, 'con-signo'))).not.toContain(aviso);
  });

  it('al ensanchar usa el tipo que tiene A, y avisa si la instrucción lo lee de otra manera', () => {
    const { veredicto } = motor.iniciar(con('movsx', 0xfbn, 0n, 8, 'sin-signo'));
    expect(veredicto).toMatchObject({ expresion: '(unsigned int)(unsigned char)251', valor: 251n });
    expect(veredicto.explicacion).toContain('MOVSX lee estos bits con signo y los tipos de C, al revés');
    expect(explicacion(con('movzx', 0xfbn, 0n))).toContain('MOVZX lee estos bits sin signo');
    expect(explicacion(con('movsx', 0xfbn, 0n))).not.toContain('Ojo');
    expect(explicacion(con('movsx', 0x7bn, 0n, 8, 'sin-signo'))).not.toContain('Ojo');
    expect(explicacion(con('truncar', 0xfffbn, 0n, 16, 'sin-signo'))).not.toContain('Ojo');
  });

  it('las constantes que no caben en `long` se escriben de manera que C las admita', () => {
    const expresion = (a: bigint, b: bigint, signo: Signo): string =>
      motor.iniciar(con('add', a, b, 64, signo)).veredicto.expresion;
    const minimo = 1n << 63n;
    expect(expresion(mascara(64), minimo - 1n, 'sin-signo')).toBe(
      '(unsigned long)18446744073709551615UL + (unsigned long)9223372036854775807',
    );
    expect(expresion(minimo, minimo + 1n, 'con-signo')).toBe(
      '(long)(-9223372036854775807 - 1) + (long)-9223372036854775807',
    );
    expect(expresion(minimo, 1n, 'sin-signo')).toBe(
      '(unsigned long)9223372036854775808UL + (unsigned long)1',
    );
  });

  it('no enseña el veredicto hasta que la cuenta termina', () => {
    const inicio = motor.iniciar(con('add', 1n, 1n));
    expect(motor.examinar(inicio, 'lenguaje')?.valor).toBe('por ver');
    expect(motor.examinar(terminar(con('add', 1n, 1n)), 'lenguaje')?.valor).toBe(
      'Definida: vale 2 y es un int',
    );
  });
});

describe('la rueda', () => {
  it('240 × 2 da una vuelta completa y −16 × 2, una hacia atrás', () => {
    expect(ruedaDe(terminar(con('mul', 0xf0n, 2n)))).toEqual({
      anchura: 8,
      marca: 0xe0n,
      vueltas: 1n,
      cruzadaConSigno: null,
    });
    expect(ruedaDe(terminar(con('imul', 0xf0n, 2n)))).toEqual({
      anchura: 8,
      marca: 0xe0n,
      vueltas: -1n,
      cruzadaConSigno: false,
    });
  });

  const aguja = (operacion: OperacionDeEnteros, a: bigint, b: bigint): string =>
    motor.examinar(terminar(con(operacion, a, b)), 'rueda/aguja')?.explicacion ?? '';

  it('cuenta las vueltas de un producto positivo, y lo que retrocede uno negativo', () => {
    expect(aguja('mul', 0xf0n, 2n)).toContain('Lleva una vuelta completa, y ese número es la mitad alta');
    expect(aguja('mul', 0xf0n, 0xfen)).toContain('Lleva 238 vueltas completas, y ese número');
    expect(aguja('imul', 0xf0n, 0xfen)).toContain('Lleva 0 vueltas completas, y ese número');
    // −16 × 2 = −32, 16 × −32 = −512, 16 × −16 = −256, −1 × 1 = −1 y 16 × −33 = −528.
    const aMedias = 'la vuelta que está a medias cuenta como entera.';
    expect(aguja('imul', 0xf0n, 2n)).toContain(
      `Ha retrocedido 32 marcas desde el 0, y la mitad alta del producto es −1: ${aMedias}`,
    );
    expect(aguja('imul', 16n, 0xe0n)).toContain(
      'Ha retrocedido 2 vueltas completas desde el 0, y la mitad alta del producto es −2.',
    );
    expect(aguja('imul', 16n, 0xf0n)).toContain('Ha retrocedido una vuelta completa desde el 0, y la mitad');
    expect(aguja('imul', 0xffn, 1n)).toContain('Ha retrocedido 1 marca desde el 0');
    expect(aguja('imul', 16n, 0xdfn)).toContain(
      `Ha retrocedido 2 vueltas completas y 16 marcas desde el 0, y la mitad alta del producto es −3: ${aMedias}`,
    );
    expect(aguja('add', 1n, 1n)).not.toContain('Lleva');
  });

  it('cada costura señala a las banderas que decide, y a ninguna si no decide nada', () => {
    const decide = (operacion: OperacionDeEnteros, costura: string): readonly string[] =>
      (motor.examinar(terminar(con(operacion, 0x81n, 3n)), costura)?.relaciones ?? []).map(
        ({ hacia }) => hacia,
      );
    const deCada = (operacion: OperacionDeEnteros): readonly (readonly string[])[] => [
      decide(operacion, 'rueda/costura-sin-signo'),
      decide(operacion, 'rueda/costura-con-signo'),
    ];
    const [cf, of] = ['banderas/cf', 'banderas/of'];
    for (const operacion of ['add', 'sub', 'cmp', 'neg'] as const)
      expect(deCada(operacion), operacion).toEqual([[cf], [of]]);
    expect(deCada('mul')).toEqual([[cf, of], []]);
    expect(deCada('imul')).toEqual([[], [cf, of]]);
    for (const operacion of ['div', 'idiv', 'shl', 'ror', 'and', 'not', 'movsx'] as const)
      expect(deCada(operacion), operacion).toEqual([[], []]);
  });

  it('al ensanchar, la rueda se hace más grande', () => {
    const inicio = motor.iniciar(con('movsx', 0xfbn, 0n));
    expect(ruedaDe(inicio)).toMatchObject({ anchura: 8, marca: 0xfbn, vueltas: null });
    expect(ruedaDe(hacer(inicio, { tipo: 'paso' }))).toMatchObject({ anchura: 32, marca: 0xffff_fffbn });
  });
});

describe('las escenas de `enteros`', () => {
  it('son las del encargo, y una más', () => {
    expect(mesaDeEnteros.escenarios.map(({ id }) => id)).toEqual([
      'uno-mas-que-el-maximo',
      'menos-uno-frente-a-cero',
      'restar-es-girar',
      'al-ensanchar',
      'multiplicar-sin-sitio',
      'dividir-no-es-desplazar',
      'menos-el-minimo',
      'libre',
    ]);
  });

  it('acaban antes de que las corte el horizonte, menos la libre, que solo tiene que caber', () => {
    for (const escenario of mesaDeEnteros.escenarios) {
      if (escenario.prediccion === undefined) continue;
      const respuesta = responderEscena(motor, escenario);
      expect(respuesta?.clase, escenario.id).toBe('respondida');
    }
  });

  it('se leen de corrido', async () => {
    const soloAlgunosBits = (id: string): boolean => !id.includes('/bit-') || /\/bit-(?:0|7)$/u.test(id);
    await expect(guionDeLaMesa(mesaDeEnteros, { mostrar: soloAlgunosBits })).toMatchFileSnapshot(
      './_pruebas/guion.txt',
    );
  });

  it('todas las operaciones se cuentan con palabras', async () => {
    const parejas: readonly (readonly [bigint, bigint, AnchuraC, Signo])[] = [
      [0xf9n, 2n, 8, 'con-signo'],
      [0x80n, 0xffn, 8, 'con-signo'],
      [5n, 0n, 8, 'sin-signo'],
      [100n, 33n, 32, 'sin-signo'],
      [mascara(64), 1n, 64, 'con-signo'],
    ];
    const lineas = OPERACIONES_DE_ENTEROS.flatMap((operacion) =>
      parejas.flatMap(([a, b, anchura, signo], indice) => {
        const configuracion = con(operacion, a, b, anchura, signo);
        const inicio = motor.iniciar(configuracion);
        const pasos = indice < 2 ? guionDeLaHistoria(motor, inicio, 12, []) : [];
        const final = terminar(configuracion);
        const alAcabar = (id: string): readonly string[] => {
          const pieza = motor.examinar(final, id);
          if (pieza === null) return [];
          const { nombre, valor, explicacion, partes } = pieza;
          return [`    ${nombre}: ${valor}. ${explicacion}`, ...partes.flatMap(alAcabar)];
        };
        return [
          `## ${operacion}, ${anchura} bits, ${signo}: ${a} y ${b}`,
          ...pasos,
          `     ${narracion(inicio, { tipo: 'completar' })}`,
          ...motor
            .piezas(final)
            .filter((id) => indice % 2 === 0 && indice < 3 && !id.startsWith('operando'))
            .flatMap(alAcabar)
            .filter((linea) => !linea.startsWith('    Bit ')),
        ];
      }),
    );
    await expect(lineas.join('\n')).toMatchFileSnapshot('./_pruebas/operaciones.txt');
  });

  it('cada acción del lector dice lo que hace antes de hacerlo', () => {
    const estado = motor.iniciar(con('add', 1n, 1n));
    const textos = (
      [
        { tipo: 'paso' },
        { tipo: 'completar' },
        { tipo: 'reiniciar' },
        { tipo: 'alternar-bit', operando: 'a', posicion: 3 },
        { tipo: 'escribir', operando: 'b', texto: ' 0x7f ' },
        { tipo: 'escribir', operando: 'b', texto: '' },
        { tipo: 'cambiar-operacion', operacion: 'truncar' },
        { tipo: 'cambiar-operacion', operacion: 'sar' },
        { tipo: 'cambiar-signo', operando: 'a', signo: 'sin-signo' },
        { tipo: 'cambiar-signo', operando: 'b', signo: 'con-signo' },
      ] as const
    ).map((accion) => `${motor.describir(accion, estado)} → ${narracion(estado, accion)}`);
    expect(textos).toMatchInlineSnapshot(`
      [
        "Sumar la columna 0 → Columna 0: 1 + 1 = 2. Se escribe 0 y pasa 1 a la columna 1.",
        "Terminar la cuenta de golpe → Queda \`0x02\`: 2, con signo o sin él. El acarreo (CF) queda en 0, porque sin signo la cuenta es 2, que cabe. El desbordamiento (OF) queda en 0, porque con signo es 2, que cabe. En C es \`(signed char)1 + (signed char)1\`. Antes de operar, C convierte los dos operandos en \`int\`. La cuenta da 2, que cabe en \`int\`.",
        "Volver a empezar la cuenta → La cuenta vuelve a empezar con los mismos operandos.",
        "Cambiar el bit 3 de A → El bit 3 de A pasa a 1. Ahora A vale 9, con signo o sin él.",
        "Escribir \`0x7f\` en B → B es \`0x7f\` y vale 127, con signo o sin él.",
        "Dejar en blanco B → No hay ningún número escrito. Vale en decimal, en hexadecimal con 0x o en binario con 0b.",
        "Elegir otra operación: Quedarse con los bits de abajo → A tiene 8 bits y no se puede recortar a tantos.",
        "Elegir otra operación: Desplazar a la derecha copiando el signo (SAR) → La cuenta es ahora «Desplazar a la derecha copiando el signo (SAR)», con los mismos bits en A y B.",
        "Declarar A sin signo en C → En C, A es ahora un \`unsigned char\`. Sus bits no cambian, ni lo que hace el procesador.",
        "Declarar B con signo en C → En C, B es ahora un \`signed char\`. Sus bits no cambian, ni lo que hace el procesador.",
      ]
    `);
  });
});
