import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { comprobar } from './_pruebas/implementaciones.ts';
import { programaDe } from './_pruebas/programas-al-azar.ts';
import { revisarMotor } from './_pruebas/revisar-motor.ts';
import { bytesDeEstructura, emitirIr, tipoDeIr } from './emisor-llvm.ts';
import { escribirFuncionDeIr, escribirModuloDeIr, nombresLocales, type ModuloDeIr } from './ir-llvm.ts';
import { motorDeLlvm } from './motor-de-llvm.ts';
import { PRELUDIO_DE_IR, numeroDeFallo } from './preludio-llvm.ts';
import * as PROGRAMAS from './programas.ts';
import { BOOL, ENT, ERRONEO, NADA, NUM, TEXTO, estructura } from './tipos.ts';

/** Entre todas estas funciones se usa todo lo que sabe hacer el emisor. */
const COMPLETO = `estructura Caja { llena: Bool, peso: Num, abre: fn(Ent) -> Ent, año: Ent }
sea DOBLE = fn(n: Ent) -> Ent { devuelve n + n; };
sea ENTRE = 7 / 2;
fn cuentas(a: Ent, b: Ent) -> Ent {
  var r = a - b * 3;
  r = -r / b % 5;
  devuelve abs(r) + min(a, b) - max(a, b);
}
fn reales(x: Num, y: Num) -> Num {
  sea a = -x + y * 0.1 - 2.5 / x % y;
  devuelve min(abs(a), raiz(x)) + max(suelo(y), num(ent(x)));
}
fn textos(t: Texto, b: Bool, x: Num, n: Ent) -> Texto {
  si t == "" o t != "á" ++ t { escribe(texto(b) ++ texto(x)); }
  devuelve texto(t) ++ texto(n);
}
fn ordenes(a: Ent, x: Num, b: Bool) -> Bool {
  sea e = a == 1 o a != 2 o a < 3 o a <= 4 o a > 5 o a >= 6;
  sea n = x == 1.0 y x != 2.0 y x < 3.0 y x <= 4.0 y x > 5.0 y x >= 6.0;
  devuelve e == n y no (b != cierto);
}
fn ramas_vacias() { si cierto { } sino { } devuelve; }
fn ramas(a: Ent) -> Ent {
  si a < 0 { devuelve 0; } sino si a < 1 { ramas_vacias(); } sino { devuelve 2; }
  si a > 7 { devuelve 1; } sino { devuelve 3; }
}
fn bucles(tope: Ent) -> fn() -> Ent {
  var suma = 0;
  para i en 0..tope { para i en i..tope { suma = suma + i; } }
  para i en 0..1 { sea suma = i; devuelve fn() -> Ent { devuelve suma; }; }
  devuelve fn() -> Ent { suma = suma + 1; sea dentro = fn() -> Ent { devuelve suma; }; devuelve dentro(); };
}
fn ent_de(n: Ent) -> Ent { devuelve n; }
fn valores(f: fn(Num) -> Num, c: Caja) -> Ent {
  sea otra = c con { llena: no c.llena, abre: DOBLE };
  sea nueva = Caja { año: otra.año, abre: ent_de, peso: f(c.peso), llena: falso };
  sea g = raiz;
  g(nueva.peso);
  devuelve nueva.abre(1);
}
regla quieta(p: Particula, dt: Num) -> Particula { devuelve p con { x: LADO - RADIO, edad: p.edad }; }
fn principal() { bucles(3)(); valores(fn(x: Num) -> Num { devuelve x; }, Caja { llena: cierto, peso: 1.0, abre: DOBLE, año: 3 }); }
`;

/** `entorno` como parámetro, como variable y dentro de una función sin nombre, al lado del parámetro oculto. */
const ENTORNO = `
fn suma(entorno: Ent) -> fn(Ent) -> Ent { devuelve fn(x: Ent) -> Ent { sea otro = entorno; devuelve otro + x; }; }
fn principal() { sea entorno = suma(2); escribe(texto(entorno(3))); }
`;

const TERMINA = /^(?:br|ret|unreachable)\b/u;

/** Lo que `opt -passes=verify` rechazaría y se puede mirar sin LLVM. */
function defectosDe({ funciones }: ModuloDeIr): readonly string[] {
  return funciones.flatMap(({ nombre, cabecera, bloques }) => {
    const defectos: string[] = [];
    const etiquetas = bloques.map(({ etiqueta }) => etiqueta ?? '0');
    if (new Set(etiquetas).size !== etiquetas.length) defectos.push('repite una etiqueta');
    const conocidos = new Set([...nombresLocales(cabecera), '%l.entorno', '%l.fn', '%l.entrada']);
    const instrucciones = bloques.flatMap((bloque) => bloque.instrucciones);
    const numerados = instrucciones.flatMap(({ define }) =>
      define !== null && /^%\d/u.test(define) ? [define] : [],
    );
    if (numerados.some((registro, lugar) => registro !== `%${lugar + 1}`)) defectos.push('salta un registro');
    for (const { etiqueta, instrucciones: suyas } of bloques) {
      const finales = suyas.filter(({ texto }) => TERMINA.test(texto));
      if (finales.length !== 1 || finales[0] !== suyas.at(-1)) defectos.push(`${etiqueta} no acaba bien`);
      for (const { texto, define } of suyas) {
        const saltos = new Set(Array.from(texto.matchAll(/(?:label|,) (%[\w.]+)/gu), ([, salto]) => salto));
        for (const usado of nombresLocales(texto)) {
          const esEtiqueta = saltos.has(usado) && etiquetas.includes(usado.slice(1));
          if (usado === define || esEtiqueta || usado.startsWith('%r.') || usado.startsWith('%"r.')) continue;
          if (!conocidos.has(usado)) defectos.push(`${usado} se usa antes de definirlo en \`${texto}\``);
        }
        if (define !== null) {
          if (conocidos.has(define)) defectos.push(`${define} se define dos veces`);
          conocidos.add(define);
        }
      }
    }
    return defectos.map((defecto) => `${nombre}: ${defecto}`);
  });
}

describe('el IR que sale de un programa', () => {
  it('es siempre el que se ha revisado', async () => {
    const ir = escribirModuloDeIr(emitirIr(comprobar(COMPLETO)));
    await expect(`${ir}\n`).toMatchFileSnapshot('_pruebas/completo.ll');
  });

  it.each(Object.entries({ ...PROGRAMAS, COMPLETO, ENTORNO, VACIO: '' }))(
    'el de %s está bien formado',
    (_, fuente) => {
      expect(defectosDe(emitirIr(comprobar(fuente)))).toEqual([]);
    },
  );

  test.prop([fc.array(fc.nat({ max: 255 }), { maxLength: 200 })])(
    'el de cualquier programa también',
    (cinta) => {
      expect(defectosDe(emitirIr(comprobar(programaDe(cinta))))).toEqual([]);
    },
  );

  it('escribe el mensaje de cada instrucción y dice de qué línea sale', () => {
    const { funciones } = emitirIr(comprobar(PROGRAMAS.HOLA));
    expect(funciones.map(({ nombre }) => nombre)).toEqual(['@f.cuadrado', '@f.principal']);
    for (const { glosa } of funciones.flatMap(({ bloques }) => bloques.flatMap((uno) => uno.instrucciones))) {
      expect(glosa).toMatch(/^[\p{Lu}`].*\.$/u);
    }
  });

  it('un programa vacío solo lleva las tablas del anfitrión', () => {
    expect(escribirModuloDeIr(emitirIr(comprobar('')))).toBe(
      [
        '@l_declaraciones = constant [0 x ptr] []',
        '@l_cuantas_declaraciones = constant i64 0',
        '@l_principal = constant %l.entrada zeroinitializer',
        '@l_reglas = constant [0 x %l.entrada] []',
        '@l_cuantas_reglas = constant i64 0',
      ].join('\n'),
    );
  });
});

describe('los tipos', () => {
  it('de L tienen el suyo en LLVM', () => {
    expect([ENT, NUM, BOOL, TEXTO, NADA].map(tipoDeIr)).toEqual(['i64', 'double', 'i1', 'ptr', 'void']);
    expect(tipoDeIr(estructura(1, 'P', []))).toBe('ptr');
    expect(tipoDeIr({ clase: 'funcion', parametros: [], retorno: NADA })).toBe('%l.fn');
    expect(() => tipoDeIr(ERRONEO)).toThrow('Un programa con errores no se traduce.');
  });

  it('una estructura ocupa lo que en C, con su relleno', () => {
    const bytes = (...tipos: readonly (typeof ENT)[]): number =>
      bytesDeEstructura(
        estructura(
          1,
          'P',
          tipos.map((tipo, i) => ({ nombre: `c${i}`, tipo })),
        ),
      );
    expect(bytes()).toBe(0);
    expect(bytes(BOOL, BOOL, BOOL)).toBe(3);
    expect(bytes(BOOL, ENT)).toBe(16);
    expect(bytes(ENT, BOOL)).toBe(16);
    expect(bytes(BOOL, BOOL, NUM, BOOL)).toBe(24);
    const funcion = { clase: 'funcion', parametros: [], retorno: NADA } as const;
    expect(
      bytesDeEstructura(
        estructura(1, 'P', [
          { nombre: 'b', tipo: BOOL },
          { nombre: 'f', tipo: funcion },
        ]),
      ),
    ).toBe(32);
  });
});

describe('el preludio', () => {
  it('define cada función una vez y numera los fallos como el anfitrión', () => {
    const definidas = Array.from(
      PRELUDIO_DE_IR.matchAll(/^(?:define|declare).*?(@[\w.]+)/gmu),
      ([, nombre]) => nombre,
    );
    expect(new Set(definidas).size).toBe(definidas.length);
    expect(definidas).toHaveLength(29);
    expect(numeroDeFallo('desbordamiento')).toBe(1);
    expect(numeroDeFallo('id-cambiado')).toBe(6);
    expect(PRELUDIO_DE_IR).toContain('call void @l_error(i32 5, i32 %linea, i32 %columna)');
  });
});

describe('el motor del emisor', () => {
  it('cuenta la traducción paso a paso', async () => {
    const fuente =
      'sea A = 3;\nfn mitad(n: Ent) -> Ent {\n  si n > A o falso { devuelve n / 2; }\n  devuelve n;\n}';
    const { relato, defectos } = revisarMotor(motorDeLlvm, { fuente });
    expect(defectos).toEqual([]);
    await expect(`${relato.join('\n')}\n`).toMatchFileSnapshot('_pruebas/historias/llvm.txt');
  });

  it.each([PROGRAMAS.CONTADOR, PROGRAMAS.REGLAS, COMPLETO])(
    'acaba con el mismo IR que de una vez %#',
    (fuente) => {
      const { estado } = motorDeLlvm.reducir(motorDeLlvm.iniciar({ fuente }), 'salir');
      let ultimo = estado;
      while (motorDeLlvm.siguiente(ultimo) !== null)
        ({ estado: ultimo } = motorDeLlvm.reducir(ultimo, 'salir'));
      const { funciones, bloques, instrucciones, esperan, operandos } = ultimo.vista;
      expect([esperan, operandos]).toEqual([[], []]);
      const escritas = funciones.map(({ nombre, cabecera }, lugar) =>
        escribirFuncionDeIr({
          nombre,
          cabecera,
          nodo: 0,
          bloques: bloques
            .filter(({ funcion }) => funcion === lugar + 1)
            .map(({ etiqueta, instrucciones: suyas }) => ({
              etiqueta,
              instrucciones: suyas.flatMap((numero) => instrucciones[numero - 1] ?? []),
            })),
        }),
      );
      expect(escritas).toEqual(emitirIr(comprobar(fuente)).funciones.map(escribirFuncionDeIr));
    },
  );

  it('`salir` acaba la expresión, la función o el programa', () => {
    let estado = motorDeLlvm.iniciar({ fuente: 'fn f(a: Ent) -> Ent { devuelve a * a; }\nfn g() {}' });
    const relato: string[] = [];
    for (const accion of [
      'paso',
      'paso',
      'paso',
      'paso',
      'paso',
      'salir',
      'salir',
      'salir',
      'salir',
      'paso',
    ] as const) {
      const anuncio = motorDeLlvm.describir(accion, estado);
      ({ estado } = motorDeLlvm.reducir(estado, accion));
      relato.push(`${anuncio} | ${estado.vista.operandos.map(({ valor }) => valor).join(' ')}`);
    }
    expect(relato).toMatchInlineSnapshot(`
      [
        "Empezar la función \`@f.f\` | ",
        "Escribir \`%a = alloca i64\` | ",
        "Escribir \`store i64 %a.arg, ptr %a\` | ",
        "Traducir \`devuelve a * a;\` | ",
        "Traducir \`a * a\` | ",
        "Seguir hasta acabar con \`a * a\` | %5",
        "Seguir hasta acabar con \`devuelve a * a;\` | ",
        "Seguir hasta acabar con la función \`@f.f\` | ",
        "Seguir hasta el final | ",
        "No queda nada por hacer | ",
      ]
    `);
  });

  it('con errores no hay nada que traducir', () => {
    const { guion, vista } = motorDeLlvm.iniciar({ fuente: 'sea a = b;' });
    expect(guion).toEqual([]);
    expect(vista.errores).toHaveLength(1);
    expect(motorDeLlvm.piezas(motorDeLlvm.iniciar({ fuente: 'sea a = b;' }))).toEqual(['error-0']);
  });
});
