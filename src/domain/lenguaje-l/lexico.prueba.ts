import { describe, expect, it } from 'vitest';
import { historiaPropia } from '../laboratorios/nucleo/historias.ts';
import { motorLexico, tokenizar } from './lexico.ts';

describe('analizador léxico de L', () => {
  it('corta palabras reservadas, identificadores con tildes y palabras blandas', () => {
    const fuente = 'sea var fn regla estructura si sino para en devuelve cierto falso no con años_1 _x y o';
    const { fichas, errores } = tokenizar(fuente);
    expect(errores).toEqual([]);
    expect(fichas.map((f) => [f.tipo, f.lexema])).toEqual([
      ['sea', 'sea'],
      ['var', 'var'],
      ['fn', 'fn'],
      ['regla', 'regla'],
      ['estructura', 'estructura'],
      ['si', 'si'],
      ['sino', 'sino'],
      ['para', 'para'],
      ['en', 'en'],
      ['devuelve', 'devuelve'],
      ['cierto', 'cierto'],
      ['falso', 'falso'],
      ['no', 'no'],
      ['con', 'con'],
      ['identificador', 'años_1'],
      ['identificador', '_x'],
      ['identificador', 'y'],
      ['identificador', 'o'],
      ['fin', ''],
    ]);
    const fichaY = fichas.find((f) => f.lexema === 'y');
    const fichaO = fichas.find((f) => f.lexema === 'o');
    const fichaX = fichas.find((f) => f.lexema === '_x');
    expect(fichaY?.esPalabraBlanda).toBe(true);
    expect(fichaO?.esPalabraBlanda).toBe(true);
    expect(fichaX?.esPalabraBlanda).toBeUndefined();
  });

  it('normaliza a NFC antes de cortar fichas y mide columnas y bytes UTF-8', () => {
    // «raíz» escrita en NFD: i + acento agudo combinante (U+0301)
    const fuenteNfd = 'sea rai\u0301z = 1;';
    const { fichas, errores } = tokenizar(fuenteNfd);
    expect(errores).toEqual([]);
    const ident = fichas[1];
    expect(ident?.lexema).toBe('raíz');
    expect(ident?.tramo.inicio).toEqual({ linea: 1, columna: 5, desplazamiento: 4 });
    // «raíz» en UTF-8 NFC ocupa 5 bytes (r=1, a=1, í=2, z=1) y 4 columnas
    expect(ident?.tramo.fin).toEqual({ linea: 1, columna: 9, desplazamiento: 9 });
  });

  it('ignora espacios, tabuladores, saltos de línea y comentarios de línea', () => {
    const fuente = '# inicio\nsea a = 1; # comentario\r\n\tsea b = 2;';
    const { fichas, errores } = tokenizar(fuente);
    expect(errores).toEqual([]);
    expect(fichas.map((f) => [f.tipo, f.tramo.inicio.linea, f.tramo.inicio.columna])).toEqual([
      ['sea', 2, 1],
      ['identificador', 2, 5],
      ['igual', 2, 7],
      ['entero', 2, 9],
      ['punto-coma', 2, 10],
      ['sea', 3, 2],
      ['identificador', 3, 6],
      ['igual', 3, 8],
      ['entero', 3, 10],
      ['punto-coma', 3, 11],
      ['fin', 3, 12],
    ]);
  });

  it('reconoce enteros con separadores y rechaza 9223372036854775808, ceros a la izquierda y 1_', () => {
    const ok = tokenizar('0 1_000_000 9223372036854775807');
    expect(ok.errores).toEqual([]);
    expect(ok.fichas.slice(0, 3).map((f) => f.valorEntero)).toEqual([
      0n,
      1_000_000n,
      9_223_372_036_854_775_807n,
    ]);

    const desborde = tokenizar('9223372036854775808');
    expect(desborde.errores).toHaveLength(1);
    expect(desborde.errores[0]?.codigo).toBe('entero-fuera-de-rango');

    const guionFinal = tokenizar('1_');
    expect(guionFinal.errores).toHaveLength(1);
    expect(guionFinal.errores[0]?.codigo).toBe('separador-entero-invalido');

    const dobleGuion = tokenizar('1__0');
    expect(dobleGuion.errores).toHaveLength(1);
    expect(dobleGuion.errores[0]?.codigo).toBe('separador-entero-invalido');

    const ceroIzq = tokenizar('01');
    expect(ceroIzq.errores).toHaveLength(1);
    expect(ceroIzq.errores[0]?.codigo).toBe('cero-a-la-izquierda');
  });

  it('reconoce reales, respeta 0..10 y corta 1._5 como entero, punto e identificador', () => {
    const reales = tokenizar('0.0 2.5 6.02e23 1.0e-9 3.5E+2');
    expect(reales.errores).toEqual([]);
    expect(reales.fichas.slice(0, 5).map((f) => [f.tipo, f.valorReal])).toEqual([
      ['real', 0],
      ['real', 2.5],
      ['real', 6.02e23],
      ['real', 1e-9],
      ['real', 350],
    ]);

    const rango = tokenizar('0..10');
    expect(rango.errores).toEqual([]);
    expect(rango.fichas.slice(0, 3).map((f) => [f.tipo, f.lexema])).toEqual([
      ['entero', '0'],
      ['punto-punto', '..'],
      ['entero', '10'],
    ]);

    const unoPuntoGuion = tokenizar('1._5');
    expect(unoPuntoGuion.errores).toEqual([]);
    expect(unoPuntoGuion.fichas.slice(0, 3).map((f) => [f.tipo, f.lexema])).toEqual([
      ['entero', '1'],
      ['punto', '.'],
      ['identificador', '_5'],
    ]);

    const expIncompleto = tokenizar('1.0e+');
    expect(expIncompleto.errores).toHaveLength(1);
    expect(expIncompleto.errores[0]?.codigo).toBe('exponente-incompleto');
  });

  it('decodifica textos con escapes y rechaza textos sin cerrar o escapes inválidos', () => {
    const ok = tokenizar('"hola\\n\\t\\"\\\\\\u{E1}\\u{1F600}"');
    expect(ok.errores).toEqual([]);
    expect(ok.fichas[0]?.valorTexto).toBe('hola\n\t"\\á😀');

    expect(tokenizar('"sin cerrar').errores[0]?.codigo).toBe('texto-sin-cerrar');
    expect(tokenizar('"salto\nlinea"').errores[0]?.codigo).toBe('texto-sin-cerrar');
    expect(tokenizar('"\\q"').errores[0]?.codigo).toBe('escape-invalido');
    expect(tokenizar('"\\u{D800}"').errores[0]?.codigo).toBe('unicode-invalido');
    expect(tokenizar('"\\u{110000}"').errores[0]?.codigo).toBe('unicode-invalido');
    expect(tokenizar('"\\u{}"').errores[0]?.codigo).toBe('unicode-invalido');
    expect(tokenizar('"\\u1234"').errores[0]?.codigo).toBe('unicode-invalido');
  });

  it('aplica la coincidencia más larga en los símbolos y sugiere alternativas en caracteres no admitidos', () => {
    const simbolos = tokenizar('-> .. == != <= >= ++ + - * / % < > = ( ) { } , : ; .');
    expect(simbolos.errores).toEqual([]);
    expect(simbolos.fichas.map((f) => f.tipo)).toEqual([
      'flecha',
      'punto-punto',
      'igual-igual',
      'distinto',
      'menor-igual',
      'mayor-igual',
      'mas-mas',
      'mas',
      'menos',
      'estrella',
      'barra',
      'porcentaje',
      'menor',
      'mayor',
      'igual',
      'abre-paren',
      'cierra-paren',
      'abre-llave',
      'cierra-llave',
      'coma',
      'dos-puntos',
      'punto-coma',
      'punto',
      'fin',
    ]);

    const signos = tokenizar("! && || @ '");
    expect(signos.errores).toHaveLength(5);
    expect(signos.errores[0]?.sugerencia).toContain('no');
    expect(signos.errores[1]?.sugerencia).toContain('y');
    expect(signos.errores[2]?.sugerencia).toContain('o');
    expect(signos.errores[4]?.sugerencia).toContain('"');

    expect(tokenizar('1_.5').errores[0]?.codigo).toBe('separador-entero-invalido');
    expect(tokenizar('"\\u{41"').errores[0]?.codigo).toBe('unicode-invalido');
    expect(tokenizar('"\\u{1234567}"').errores[0]?.codigo).toBe('unicode-invalido');
    expect(tokenizar('"hola\\').errores[0]?.codigo).toBe('texto-sin-cerrar');
    expect(tokenizar('a\rb').fichas.map((f) => f.tramo.inicio.linea)).toEqual([1, 2, 2]);
  });

  it('recorre el léxico paso a paso con el contrato Motor y conserva todos los invariantes', () => {
    const historia = historiaPropia(motorLexico, {
      id: 'paso-a-paso',
      titulo: 'Paso a paso',
      invitacion: 'Mira cómo corta cada ficha.',
      configuracion: { fuente: 'sea x = @ + 2;' },
      horizonte: 50,
      fotogramas: [0],
    });
    expect(historia.terminada).toBe(true);
    expect(historia.estado.errores).toHaveLength(1);
    expect(JSON.stringify(historia.estado)).toBeTypeOf('string');
    for (const inv of motorLexico.invariantes) {
      expect(inv.seCumple(historia.estado), inv.nombre).toBe(true);
    }
    const piezas = motorLexico.piezas(historia.estado);
    expect(piezas).toContain('error-0');
    for (const id of piezas) {
      expect(motorLexico.examinar(historia.estado, id)).not.toBeNull();
    }
    expect(motorLexico.examinar(historia.estado, 'ficha-999')).toBeNull();
    expect(motorLexico.examinar(historia.estado, 'error-999')).toBeNull();
    expect(motorLexico.examinar(historia.estado, 'desconocida')).toBeNull();
    expect(motorLexico.momento?.(historia.estado)).toBe(
      historia.estado.fichas.length + historia.estado.errores.length,
    );
    const yaTerminado = motorLexico.reducir(historia.estado, 'avanzar');
    expect(yaTerminado.estado).toBe(historia.estado);
    expect(motorLexico.narrar(yaTerminado.sucesos[0] ?? { tipo: 'sin-efecto', motivo: '' }).texto).toContain(
      'final',
    );
  });
});
