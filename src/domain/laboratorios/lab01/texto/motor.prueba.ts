import { describe, expect, it } from 'vitest';
import { guionDeLaHistoria, guionDeLaMesa } from '../comun/_pruebas/guion.ts';
import { leerTodo, type Codificacion } from './codigos.ts';
import type { AccionDeTexto, AlFallar, ConfiguracionDeTexto, EstadoDeTexto, Linea } from './estado.ts';
import { mesaDeTexto } from './mesa.ts';
import { motorDeTexto as motor } from './motor.ts';
import { letrasDe, medir, puntosDe, textoDe } from './programa.ts';
import {
  dibujarLetra,
  dibujoDe,
  enPython,
  escribirEntrada,
  nombrar,
  papelDe,
  partir,
  textoEscrito,
} from './textos.ts';

const PASO: AccionDeTexto = { tipo: 'paso' };
const TERMINAR: AccionDeTexto = { tipo: 'terminar-linea' };

const escribe = (codificacion: Codificacion = 'utf-8'): Linea => ({ clase: 'escribe', codificacion });
const lee = (codificacion: Codificacion = 'utf-8', alFallar: AlFallar = 'sustituir'): Linea => ({
  clase: 'lee',
  codificacion,
  alFallar,
});
const conTexto = (texto: string, ...lineas: readonly Linea[]): ConfiguracionDeTexto => ({
  entrada: { clase: 'texto', texto },
  lineas,
});
const conBytes = (bytes: readonly number[], ...lineas: readonly Linea[]): ConfiguracionDeTexto => ({
  entrada: { clase: 'bytes', bytes },
  lineas,
});

const hacer = (estado: EstadoDeTexto, ...acciones: readonly AccionDeTexto[]): EstadoDeTexto =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

function acabar(estado: EstadoDeTexto): EstadoDeTexto {
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual))
    actual = motor.reducir(actual, accion).estado;
  return actual;
}
const ejecutar = (configuracion: ConfiguracionDeTexto): EstadoDeTexto => acabar(motor.iniciar(configuracion));

const narracion = (estado: EstadoDeTexto, accion: AccionDeTexto): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

/** Los invariantes que no se cumplen, contando también los que ahí no se exigen. */
const fallan = (estado: EstadoDeTexto): readonly number[] =>
  motor.invariantes.flatMap(({ seCumple }, cual) => (seCumple(estado) ? [] : [cual]));

describe('medir un texto', () => {
  it('sale distinto según lo que se cuente', () => {
    expect(medir(puntosDe('👍🏽'))).toEqual({ bytes: 8, unidades: 4, puntos: 2, letras: 1 });
    expect(medir(puntosDe('año'))).toEqual({ bytes: 4, unidades: 3, puntos: 3, letras: 3 });
    expect(medir([])).toEqual({ bytes: 0, unidades: 0, puntos: 0, letras: 0 });
    expect(letrasDe(puntosDe('e\u0301🇪🇸a'))).toEqual(['e\u0301', '🇪🇸', 'a']);
  });

  it('al separar las letras no se pierde ninguna de vista', () => {
    expect(['ñ', '*', ' ', '\u200B', '\r\n', '🏳️‍🌈'].map(dibujarLetra)).toEqual([
      'ñ',
      '*',
      '␣',
      'U+200B',
      'U+000D U+000A',
      '🏳️‍🌈',
    ]);
  });

  it('una letra que en las frases del libro sería una marca se dibuja tal cual y se escribe protegida', () => {
    for (const letra of ['\\', '`', '*', '[', ']']) {
      const [punto = 0] = puntosDe(letra);
      expect(dibujoDe(punto)).toBe(letra);
      expect(dibujarLetra(letra)).toBe(letra);
      expect(textoEscrito([punto])).toBe(`«\\${letra}»`);
      expect(nombrar(punto)).toBe(`«\\${letra}»`);
    }
  });

  it('dentro de una frase, lo que no se ve va con su número, y las cuentas salen', () => {
    const escrito = (texto: string): string => textoEscrito(puntosDe(texto));
    expect(escrito('cafÃ\u0083Â©')).toBe(String.raw`«cafÃ\[U+0083\]Â©»`);
    expect(escrito('\u202Eabc')).toBe(String.raw`«\[U+202E\]abc»`);
    expect(escrito('a b\u00A0c\r\n')).toBe(String.raw`«a b\[U+00A0\]c\[U+000D\]\[U+000A\]»`);
    expect(escrito('a\u200D')).toBe(String.raw`«a\[U+200D\]»`);
    expect(escrito('a\uFE0F')).toBe(String.raw`«a\[U+FE0F\]»`);
    expect(escrito('\u0301a')).toBe('«\u25CC\u0301a»');
    expect(escrito('*')).toBe(String.raw`«\*»`);
  });

  it('lo que pega un emoji se queda si se nota', () => {
    const escocia = '🏴\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}';
    for (const letra of ['🏳️‍🌈', '👩‍👩‍👧', '❤️', '👍🏽', 'e\u0301', escocia]) {
      expect(textoEscrito(puntosDe(letra))).toBe(`«${letra}»`);
      expect(dibujarLetra(letra)).toBe(letra);
    }
    expect(textoEscrito(puntosDe('👩\u200D'))).toBe(String.raw`«👩\[U+200D\]»`);
  });

  it('una cifra solo es un emoji si lleva detrás la tecla', () => {
    const escrito = (texto: string): string => textoEscrito(puntosDe(texto));
    expect(escrito('1\uFE0F\u20E3')).toBe('«1\uFE0F\u20E3»');
    expect(escrito('1\u034F2')).toBe(String.raw`«1\[U+034F\]2»`);
    expect(escrito('#\uFE0F')).toBe(String.raw`«#\[U+FE0F\]»`);
  });

  it('un punto que no existe se ve como un U+FFFD', () => {
    expect(textoDe([0x41, 0xd83d, 0x1f_ffff])).toBe('A\uFFFD\uFFFD');
  });
});

describe('el texto entre comillas de Python', () => {
  it('lo que se ve va tal cual, y lo demás, con su número', () => {
    expect(enPython('año, 👍🏽 *[x]*')).toBe('año, 👍🏽 *[x]*');
    expect(enPython('\n\r\t')).toBe(String.raw`\n\r\t`);
    expect(enPython("d'\\")).toBe(String.raw`d\'\\`);
    expect(enPython('\u0000\u007F\u00A0')).toBe(String.raw`\x00\x7f\xa0`);
    expect(enPython('\u200B\uD83D\u{E0001}')).toBe(String.raw`\u200b\ud83d\U000e0001`);
  });

  it('un acento grave no cierra el código en el que va escrito', () => {
    expect(escribirEntrada({ clase: 'texto', texto: '`' })).toBe(String.raw`t = '\x60'`);
    expect(escribirEntrada({ clase: 'bytes', bytes: [0xc3, 0xb1] })).toBe("b = bytes.fromhex('c3 b1')");
  });
});

describe('la marca y la carga de un byte', () => {
  it('la marca llega hasta el primer 0', () => {
    expect([0x41, 0xb1, 0xc3, 0xe2, 0xf0].map(partir)).toEqual([
      { marca: '0', carga: '1000001' },
      { marca: '10', carga: '110001' },
      { marca: '110', carga: '00011' },
      { marca: '1110', carga: '0010' },
      { marca: '11110', carga: '000' },
    ]);
    expect([0xf7, 0xf8, 0xff].map(partir)).toEqual([
      { marca: '11110', carga: '111' },
      { marca: '11111000', carga: '' },
      { marca: '11111111', carga: '' },
    ]);
  });

  it('de cada byte se dice lo mismo que hace con él quien lee', () => {
    for (let byte = 0; byte < 256; byte += 1) {
      const [solo] = leerTodo([byte], 'utf-8');
      const imposible = /no puede abrir ninguna|no hay ningún byte así/u.test(papelDe(byte));
      expect(imposible, byte.toString(16)).toBe(solo?.motivo === 'primero-imposible');
      expect(papelDe(byte).includes('es de en medio'), byte.toString(16)).toBe(
        solo?.motivo === 'continuacion-suelta',
      );
    }
    expect(papelDe(0xc0)).toBe(
      'Tiene la marca de los que abren una letra de 2 bytes, pero no puede abrir ninguna: con él solo saldrían puntos que caben en uno.',
    );
    expect(papelDe(0xf5)).toBe(
      'Tiene la marca de los que abren una letra de 4 bytes, pero no puede abrir ninguna: saldría un punto mayor que U+10FFFF, que es el último.',
    );
  });

  it('medio par existe como punto, y lo que pasa de U+10FFFF no', () => {
    expect(nombrar(0xd83d)).toBe('U+D83D, que es medio par de UTF-16');
    expect(nombrar(0x11_0000)).toBe('U+110000, que no existe');
    expect(nombrar(0x83)).toBe('U+0083, que no se ve');
  });
});

describe('ejecutar el programa', () => {
  it('va de punto en punto al escribir y de byte en byte al leer', () => {
    const inicial = motor.iniciar(conTexto('añ', escribe(), lee()));
    const cuantos = (estado: EstadoDeTexto): readonly number[] => [
      estado.linea,
      estado.hechos,
      estado.bytes.length,
      estado.leidos.length,
    ];
    const pasos = [1, 2, 3, 4, 5].map((n) =>
      cuantos(hacer(inicial, ...Array.from({ length: n }, () => PASO))),
    );
    expect(pasos).toEqual([
      [0, 1, 1, 0],
      [1, 0, 3, 0],
      [1, 1, 3, 1],
      [1, 2, 3, 1],
      [2, 0, 3, 2],
    ]);
  });

  it('en UTF-16 lee de dos en dos', () => {
    const estado = hacer(motor.iniciar(conBytes([0x41, 0, 0x42, 0], lee('utf-16-le'))), PASO);
    expect([estado.hechos, estado.leidos.length]).toEqual([2, 1]);
  });

  it('un byte que no sigue la letra se mira dos veces', () => {
    const inicial = motor.iniciar(conBytes([0xe2, 0x41], lee()));
    const [uno, dos, tres] = [
      hacer(inicial, PASO),
      hacer(inicial, PASO, PASO),
      hacer(inicial, PASO, PASO, PASO),
    ];
    expect([uno.hechos, dos.hechos, tres.linea]).toEqual([1, 1, 1]);
    expect(textoDe(tres.texto)).toBe('\uFFFDA');
  });

  it('al pararse deja `t` como estaba y no hace nada más', () => {
    const estado = ejecutar(
      conTexto('ñ', escribe(), { clase: 'corta', desde: 1 }, lee('utf-8', 'parar'), escribe()),
    );
    expect(estado.parada).toMatchObject({
      clase: 'no-se-puede-leer',
      leido: { motivo: 'continuacion-suelta' },
    });
    expect([textoDe(estado.texto), estado.linea]).toEqual(['ñ', 2]);
    expect(motor.siguiente(estado)).toBeNull();
    expect(motor.reducir(estado, PASO).estado).toBe(estado);
  });

  it('se para también si la letra se corta al final, aunque nadie compruebe nada', () => {
    const final = (alFallar: AlFallar): EstadoDeTexto =>
      ejecutar(conBytes([0x41, 0xc3], lee('utf-8', alFallar)));
    expect(final('sustituir').parada).toBeNull();
    expect(textoDe(final('sustituir').texto)).toBe('A\uFFFD');
    expect(final('parar').parada).toMatchObject({ leido: { motivo: 'cortada' } });
    expect(final('sin-mirar').parada).toMatchObject({ leido: { motivo: 'mas-alla-del-final' } });
  });

  it('se para si una codificación no puede escribir una letra', () => {
    const estado = ejecutar(conTexto('a€', escribe('latin-1'), lee('latin-1')));
    expect(estado.parada).toEqual({
      clase: 'no-se-puede-escribir',
      punto: 0x20ac,
      codificacion: 'latin-1',
      perdidos: 1,
      habia: false,
    });
    expect(motor.examinar(estado, 'bytes')?.valor).toBe('no llega a existir');
  });

  it('si escribir falla, `b` se queda como estaba antes de esa línea', () => {
    const alPararse = (...lineas: readonly Linea[]): readonly [EstadoDeTexto, string] => {
      let antes = motor.iniciar(conTexto('ab€', ...lineas));
      for (let accion = motor.siguiente(antes); accion !== null; accion = motor.siguiente(antes)) {
        const { estado } = motor.reducir(antes, accion);
        if (estado.parada !== null) return [estado, narracion(antes, accion)];
        antes = estado;
      }
      throw new Error('no se para');
    };
    const [sola, dicho] = alPararse(escribe('latin-1'));
    expect([sola.bytes, sola.previo, sola.cortes]).toEqual([[], null, []]);
    expect(dicho).toBe(
      'Python se para con un `UnicodeEncodeError`: U+20AC, «€», no está en Latin-1, que acaba en U+00FF. Los 2 bytes que llevaba escritos se pierden, y `b` no llega a existir.',
    );
    const [otra, dichoDeOtra] = alPararse(escribe(), escribe('latin-1'));
    expect([otra.bytes, otra.escritoEn, otra.cortes]).toEqual([
      [0x61, 0x62, 0xe2, 0x82, 0xac],
      'utf-8',
      [0, 1, 2],
    ]);
    expect(dichoDeOtra).toContain('y `b` se queda como estaba.');
    const [leida] = alPararse(escribe(), lee(), escribe('latin-1'));
    expect([leida.leyendo, leida.leidos.length, fallan(leida)]).toEqual([lee(), 3, []]);
    // Mientras se escribe se dice de quién son esos bytes, y con el primero que falla no se pierde ninguno.
    const aMedias = hacer(motor.iniciar(conTexto('ab€', escribe('latin-1'))), PASO);
    expect(motor.examinar(aMedias, 'bytes')?.explicacion).toContain('no los tiene hasta que la línea acaba');
    expect(narracion(motor.iniciar(conTexto('€', escribe('latin-1'))), PASO)).toMatch(
      /U\+00FF\. `b` no llega a existir\.$/u,
    );
    expect(narracion(hacer(motor.iniciar(conTexto('a€', escribe('latin-1'))), PASO), PASO)).toContain(
      'El byte que llevaba escrito se pierde, y',
    );
  });

  it('sin ningún byte, se dice si `b` está vacío o si nadie le ha dado un valor', () => {
    const valor = (estado: EstadoDeTexto): string => motor.examinar(estado, 'bytes')?.valor ?? '';
    expect(valor(motor.iniciar(conTexto('a', escribe())))).toBe('todavía no hay');
    expect(valor(ejecutar(conTexto('', escribe())))).toBe('ninguno');
    expect(valor(motor.iniciar(conBytes([], lee())))).toBe('ninguno');
  });

  it('escribir otra vez borra los bytes de antes, también si no hay nada que escribir', () => {
    expect(ejecutar(conTexto('ab', escribe(), escribe('utf-16-le'))).bytes).toEqual([0x61, 0, 0x62, 0]);
    expect(ejecutar(conBytes([], lee(), escribe())).bytes).toEqual([]);
  });

  it('cortar quita bytes del principio, y las letras que quedan enteras saben dónde están', () => {
    const estado = ejecutar(conTexto('añb', escribe(), { clase: 'corta', desde: 1 }));
    expect([estado.bytes, estado.cortes]).toEqual([
      [0xc3, 0xb1, 0x62],
      [null, 0, 2],
    ]);
    expect(ejecutar(conTexto('a', escribe(), { clase: 'corta', desde: 9 })).bytes).toEqual([]);
  });

  it('normalizar junta o separa los acentos', () => {
    const con = (texto: string, forma: 'NFC' | 'NFD'): readonly number[] =>
      ejecutar(conTexto(texto, { clase: 'normaliza', forma })).texto;
    expect(con('e\u0301', 'NFC')).toEqual([0xe9]);
    expect(con('é', 'NFD')).toEqual([0x65, 0x301]);
  });

  it('no se admiten más puntos ni más bytes de los que se pueden dibujar', () => {
    expect(motor.iniciar(conTexto('a'.repeat(40), escribe())).texto).toHaveLength(32);
    expect(
      motor.iniciar(
        conBytes(
          Array.from({ length: 200 }, () => 65),
          lee(),
        ),
      ).bytes,
    ).toHaveLength(128);
  });
});

describe('lo que puede tocar el lector', () => {
  const programa = motor.iniciar(conTexto('ñ', escribe(), { clase: 'corta', desde: 0 }, lee()));

  it('escribir otro texto vuelve a empezar, y si el programa empezaba leyendo, antes lo escribe', () => {
    expect(hacer(programa, PASO, { tipo: 'escribir', texto: 'hola' })).toMatchObject({ linea: 0, bytes: [] });
    const deBytes = motor.iniciar(conBytes([0x41], lee('utf-16-le')));
    expect(hacer(deBytes, { tipo: 'escribir', texto: 'a' }).lineas).toEqual([
      escribe('utf-16-le'),
      lee('utf-16-le'),
    ]);
  });

  it('poner bytes quita las líneas de antes de leer, y si no se leía nada, los lee en UTF-8', () => {
    const puesto = hacer(programa, { tipo: 'poner-bytes', texto: ' c3B1  41 ' });
    expect([puesto.bytes, puesto.lineas]).toEqual([[0xc3, 0xb1, 0x41], [lee()]]);
    const soloEscribe = motor.iniciar(conTexto('a', escribe('latin-1')));
    expect(hacer(soloEscribe, { tipo: 'poner-bytes', texto: '' })).toMatchObject({
      bytes: [],
      lineas: [lee()],
    });
  });

  it('cambiar un bit vuelve a leer desde el principio', () => {
    const final = acabar(programa);
    const cambiado = hacer(final, { tipo: 'alternar-bit', byte: 0, bit: 5 });
    expect(cambiado).toMatchObject({
      linea: 2,
      hechos: 0,
      bytes: [0xe3, 0xb1],
      leidos: [],
      leyendo: null,
      cortes: [],
    });
    expect(textoDe(acabar(cambiado).texto)).toBe('\uFFFD');
  });

  it('cambiar un bit de lo que se ha escrito no repite nada', () => {
    const escrito = ejecutar(conTexto('ñ', escribe()));
    expect(hacer(escrito, { tipo: 'alternar-bit', byte: 1, bit: 0 })).toMatchObject({
      linea: 1,
      bytes: [0xc3, 0xb0],
    });
    const normalizado = ejecutar(conBytes([0x65, 0xcc, 0x81], lee(), { clase: 'normaliza', forma: 'NFC' }));
    expect(hacer(normalizado, { tipo: 'alternar-bit', byte: 0, bit: 0 })).toMatchObject({
      linea: 0,
      parada: null,
    });
  });

  it('cambiar un bit a mitad de escribir no descoloca las letras que faltan', () => {
    const aMedias = hacer(motor.iniciar(conTexto('ñu', escribe())), PASO);
    const tocado = hacer(aMedias, { tipo: 'alternar-bit', byte: 0, bit: 0 });
    expect(tocado).toMatchObject({ linea: 0, hechos: 1, bytes: [0xc2, 0xb1], cortes: [null] });
    const final = acabar(tocado);
    expect([final.bytes, final.cortes, fallan(final)]).toEqual([[0xc2, 0xb1, 0x75], [null, 2], []]);
  });

  it('cambiar un bit de unos bytes que no se podían leer quita el error', () => {
    const parado = ejecutar(conBytes([0xc1], lee('utf-8', 'parar')));
    expect(hacer(parado, { tipo: 'alternar-bit', byte: 0, bit: 7 })).toMatchObject({
      linea: 0,
      parada: null,
    });
  });

  it('las líneas se cambian de una en una, y el programa vuelve a empezar', () => {
    const cambia = (accion: AccionDeTexto): EstadoDeTexto => hacer(programa, TERMINAR, accion);
    expect(cambia({ tipo: 'cambiar-codificacion', linea: 0, codificacion: 'latin-1' })).toMatchObject({
      linea: 0,
      bytes: [],
      lineas: [escribe('latin-1'), { clase: 'corta', desde: 0 }, lee()],
    });
    expect(cambia({ tipo: 'cambiar-codificacion', linea: 2, codificacion: 'latin-1' }).lineas[2]).toEqual(
      lee('latin-1'),
    );
    expect(cambia({ tipo: 'cambiar-fallo', linea: 2, alFallar: 'sin-mirar' }).lineas[2]).toEqual(
      lee('utf-8', 'sin-mirar'),
    );
    expect(cambia({ tipo: 'cortar', linea: 1, desde: 1 }).lineas[1]).toEqual({ clase: 'corta', desde: 1 });
  });

  it('lo que no se puede hacer no cambia nada, y dice por qué', async () => {
    const vacio = motor.iniciar(conTexto('', escribe()));
    const latin = motor.iniciar(conBytes([0xc3, 0xb1], lee('latin-1')));
    const ciego = motor.iniciar(conBytes([0xc3, 0xb1], lee('utf-8', 'sin-mirar')));
    const casos: readonly [EstadoDeTexto, AccionDeTexto][] = [
      [acabar(programa), PASO],
      [ejecutar(conBytes([0xff], lee('utf-8', 'parar'))), TERMINAR],
      [programa, { tipo: 'escribir', texto: 'a'.repeat(33) }],
      [programa, { tipo: 'poner-bytes', texto: 'C3 B' }],
      [programa, { tipo: 'poner-bytes', texto: 'ñ' }],
      [programa, { tipo: 'poner-bytes', texto: '00'.repeat(129) }],
      [programa, { tipo: 'cambiar-codificacion', linea: 1, codificacion: 'utf-8' }],
      [programa, { tipo: 'cambiar-codificacion', linea: 3, codificacion: 'utf-8' }],
      [ciego, { tipo: 'cambiar-codificacion', linea: 0, codificacion: 'utf-16-le' }],
      [latin, { tipo: 'cambiar-fallo', linea: 0, alFallar: 'sin-mirar' }],
      [programa, { tipo: 'cambiar-fallo', linea: 0, alFallar: 'parar' }],
      [programa, { tipo: 'cortar', linea: 0, desde: 1 }],
      [programa, { tipo: 'cortar', linea: 1, desde: -1 }],
      [programa, { tipo: 'cortar', linea: 1, desde: 0.5 }],
      [vacio, { tipo: 'alternar-bit', byte: 0, bit: 0 }],
      [latin, { tipo: 'alternar-bit', byte: 2, bit: 0 }],
      [latin, { tipo: 'alternar-bit', byte: -1, bit: 0 }],
      [latin, { tipo: 'alternar-bit', byte: 0.5, bit: 0 }],
      [latin, { tipo: 'alternar-bit', byte: 0, bit: 8 }],
      [latin, { tipo: 'alternar-bit', byte: 0, bit: -1 }],
      [latin, { tipo: 'alternar-bit', byte: 0, bit: 1.5 }],
    ];
    for (const [estado, accion] of casos) expect(motor.reducir(estado, accion).estado).toBe(estado);
    const dicho = casos.map(
      ([estado, accion]) => `${JSON.stringify(accion).slice(0, 80)}\n  ${narracion(estado, accion)}`,
    );
    await expect(`${dicho.join('\n')}\n`).toMatchFileSnapshot('./_pruebas/no-procede.txt');
  });

  it('acabar la línea cuenta solo cómo ha quedado', () => {
    expect(narracion(programa, TERMINAR)).toBe('`b` tiene ya 2 bytes.');
    expect(narracion(hacer(programa, TERMINAR, TERMINAR), TERMINAR)).toBe('`t` es «ñ», con 1 punto.');
    const mal = motor.iniciar(conBytes([0x41, 0xff], lee('utf-8', 'parar')));
    expect(narracion(mal, TERMINAR)).toBe(
      'Python se para con un `UnicodeDecodeError`, y `t` se queda como estaba.',
    );
  });
});

describe('lo que vigila la mesa', () => {
  const leido = ejecutar(conBytes([0xc3, 0xb1, 0x41], lee()));
  const escrito = ejecutar(conTexto('ñA', escribe()));

  it('nada falla en un estado bueno', () => {
    expect(
      [leido, escrito, hacer(motor.iniciar(conBytes([0xe2, 0x82], lee())), PASO)].flatMap(fallan),
    ).toEqual([]);
  });

  it('nota un byte escrito que no toca y una letra de menos', () => {
    expect(fallan({ ...escrito, bytes: escrito.bytes.with(1, 0xb0) })).toEqual([0]);
    expect(fallan({ ...escrito, cortes: [0] })).toEqual([0]);
    expect(fallan({ ...escrito, cortes: [0, 1] })).toEqual([0]);
    expect(fallan({ ...escrito, cortes: [null, 2] })).toEqual([]);
    expect(fallan({ ...escrito, cortes: [null, null] })).toEqual([]);
  });

  it('nota un trozo que se salta un byte, uno que se repite y uno que falta', () => {
    const [enie, a] = leido.leidos;
    if (enie === undefined || a === undefined) throw new Error('faltan letras');
    expect(fallan({ ...leido, leidos: [enie] })).toEqual([1]);
    expect(fallan({ ...leido, leidos: [{ ...enie, desde: 1, punto: null }, a] })).toEqual([1]);
    expect(fallan({ ...leido, leidos: [enie, { ...a, desde: 1, punto: null }] })).toEqual([1]);
    const aMedias = hacer(motor.iniciar(conBytes([0x41, 0xe2, 0x82], lee())), PASO, PASO);
    expect(fallan({ ...aMedias, lector: { ...aMedias.lector, desde: 0 } })).toEqual([1]);
  });

  it('nota una letra que ocupa más bytes de los suyos, y solo lo exige a quien comprueba', () => {
    const ciego = ejecutar(conBytes([0xc0, 0xaf], lee('utf-8', 'sin-mirar')));
    const medioPar = ejecutar(conBytes([0xed, 0xa0, 0xbd], lee('utf-8', 'sin-mirar')));
    expect([fallan(ciego), fallan(medioPar)]).toEqual([[2], [2]]);
    const [, , ocupa] = motor.invariantes;
    expect([ciego, leido].map((estado) => ocupa?.exigible?.(estado))).toEqual([false, true]);
  });
});

/* Lo que se lee ----------------------------------------------------------------------------------- */

const CASOS: readonly (readonly [string, ConfiguracionDeTexto, ...AccionDeTexto[]])[] = [
  ['todas las clases de punto, en UTF-8', conTexto('a ñ€😀\u200B\u0301*', escribe(), lee())],
  ['todas las clases de punto, en UTF-16', conTexto('a€😀', escribe('utf-16-le'), lee('utf-16-le'))],
  ['en Latin-1', conTexto('añ', escribe('latin-1'), lee('latin-1'))],
  ['lo que Latin-1 no sabe escribir', conTexto('a€', escribe('latin-1'))],
  ['lo que Latin-1 no sabe escribir, con algo antes en `b`', conTexto('a€', escribe(), escribe('latin-1'))],
  ['unos bytes que no pueden abrir nada', conBytes([0xc0, 0xf7, 0x41], lee('utf-8', 'sin-mirar'))],
  ['medio par, que no se puede escribir', conTexto('\uD83D', escribe())],
  ['Latin-1 leído como UTF-8', conTexto('año', escribe('latin-1'), lee())],
  ['bytes imposibles', conBytes([0xc1, 0xf5, 0xf8, 0xb1], lee())],
  ['letras cortadas por otra', conBytes([0xf0, 0x9f, 0x41, 0xe2, 0xc3, 0xb1], lee())],
  ['bytes de más, medio par y pasado del final', conBytes([0xe0, 0x9f, 0xed, 0xa0, 0xf4, 0x90], lee())],
  ['una letra sin acabar', conBytes([0x41, 0xf0, 0x9f, 0x98], lee())],
  ['una letra sin acabar, con error', conBytes([0xe2, 0x82], lee('utf-8', 'parar'))],
  [
    'sin mirar, bytes de más y medio par',
    conBytes([0xc0, 0xaf, 0xed, 0xa0, 0xbd, 0xb1], lee('utf-8', 'sin-mirar')),
  ],
  ['sin mirar, más allá del final', conBytes([0xf8, 0x41], lee('utf-8', 'sin-mirar'))],
  ['sin mirar, un punto que no existe', conBytes([0xf7, 0xbf, 0xbf, 0xbf], lee('utf-8', 'sin-mirar'))],
  [
    'pares de UTF-16 mal puestos',
    conBytes([0x00, 0xde, 0x3d, 0xd8, 0x41, 0x00, 0x3d, 0xd8, 0x00], lee('utf-16-le')),
  ],
  ['medio par de UTF-16 al final, con error', conBytes([0x3d, 0xd8], lee('utf-16-le', 'parar'))],
  ['nada que escribir ni que leer', conTexto('', escribe(), lee(), { clase: 'corta', desde: 0 })],
  [
    'cortar y normalizar',
    conTexto(
      'e\u0301',
      { clase: 'normaliza', forma: 'NFD' },
      { clase: 'normaliza', forma: 'NFC' },
      escribe(),
      { clase: 'corta', desde: 1 },
      { clase: 'corta', desde: 5 },
      escribe('utf-16-le'),
      { clase: 'corta', desde: 2 },
    ),
  ],
  ['un texto largo', conTexto('n'.repeat(32), escribe(), lee('utf-16-le'))],
  ['cortar tres de una vez', conTexto('años', escribe(), { clase: 'corta', desde: 3 })],
];

describe('lo que se cuenta', () => {
  it('las escenas se leen de corrido', async () => {
    await expect(guionDeLaMesa(mesaDeTexto)).toMatchFileSnapshot('./_pruebas/guion.txt');
  });

  it('cada clase de letra y cada manera de estropearla', async () => {
    const lineas = CASOS.flatMap(([titulo, configuracion]) => {
      const pasos = [0, 1, 2, 3, 5, 8, 13, 21, 34, 64];
      return [`## ${titulo}`, ...guionDeLaHistoria(motor, motor.iniciar(configuracion), 80, pasos)];
    });
    await expect(`${lineas.join('\n')}\n`).toMatchFileSnapshot('./_pruebas/casos.txt');
  });

  it('cada acción dice lo que hace antes de hacerlo, y lo cuenta después', async () => {
    const estado = motor.iniciar(conTexto('ñ', escribe(), { clase: 'corta', desde: 0 }, lee()));
    const enBytes = hacer(estado, TERMINAR);
    const acciones: readonly [EstadoDeTexto, AccionDeTexto][] = [
      [estado, TERMINAR],
      [enBytes, { tipo: 'reiniciar' }],
      [estado, { tipo: 'escribir', texto: '' }],
      [estado, { tipo: 'escribir', texto: 'a`*[b]*`\\' }],
      [estado, { tipo: 'escribir', texto: 'n'.repeat(50) }],
      [estado, { tipo: 'escribir', texto: 'a\u202Eb' }],
      [estado, { tipo: 'escribir', texto: 'n'.repeat(32) }],
      [estado, { tipo: 'poner-bytes', texto: ' ' }],
      [estado, { tipo: 'poner-bytes', texto: 'c3 b1' }],
      [estado, { tipo: 'cambiar-codificacion', linea: 0, codificacion: 'utf-16-le' }],
      [estado, { tipo: 'cambiar-codificacion', linea: 2, codificacion: 'latin-1' }],
      [estado, { tipo: 'cambiar-fallo', linea: 2, alFallar: 'parar' }],
      [estado, { tipo: 'cambiar-fallo', linea: 2, alFallar: 'sin-mirar' }],
      [
        hacer(estado, { tipo: 'cambiar-fallo', linea: 2, alFallar: 'parar' }),
        { tipo: 'cambiar-fallo', linea: 2, alFallar: 'sustituir' },
      ],
      [estado, { tipo: 'cortar', linea: 1, desde: 1 }],
      [estado, { tipo: 'cortar', linea: 1, desde: 2 }],
      [hacer(enBytes, { tipo: 'cortar', linea: 1, desde: 1 }, TERMINAR), PASO],
      [hacer(estado, { tipo: 'cortar', linea: 1, desde: 2 }, TERMINAR), PASO],
      [enBytes, { tipo: 'alternar-bit', byte: 1, bit: 7 }],
    ];
    const lineas = acciones.map(
      ([antes, accion]) => `${motor.describir(accion, antes)}\n  ${narracion(antes, accion)}`,
    );
    await expect(`${lineas.join('\n')}\n`).toMatchFileSnapshot('./_pruebas/acciones.txt');
  });

  it('las piezas que no existen no se inventan', () => {
    const leyendo = hacer(motor.iniciar(conBytes([0x41, 0xf8], lee())), PASO);
    const inexistentes = [
      'nada',
      'programa/linea-0',
      'programa/linea-2',
      'programa/linea-01',
      'texto/punto-0',
      'texto/punto-1',
      'bytes/byte-2',
      'bytes/byte-01',
      'bytes/byte-0/otra',
      'bytes/byte-1/carga',
      'lector/lleva',
      'lector/trozo-0',
      'lector/trozo-2',
      'medidas/palabras',
    ];
    expect(inexistentes.filter((id) => motor.examinar(leyendo, id) !== null)).toEqual([]);
    const sinLeer = motor.iniciar(conBytes([0x41], lee()));
    expect(['lector', 'lector/espera'].map((id) => motor.examinar(sinLeer, id))).toEqual([null, null]);
    const enUtf16 = hacer(motor.iniciar(conBytes([0x41, 0], lee('utf-16-le'))), PASO);
    expect(motor.examinar(enUtf16, 'bytes/byte-0/marca')).toBeNull();
  });
});
