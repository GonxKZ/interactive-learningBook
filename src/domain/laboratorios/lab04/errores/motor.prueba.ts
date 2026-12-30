import { describe, expect, it } from 'vitest';
import { leerMesa, leerPiezas } from '../comun/_pruebas/lectura.ts';
import { escenariosDeErrores } from './escenarios.ts';
import { mesaDeErrores } from './mesa.ts';
import { motorDeErrores } from './motor.ts';
import type { AccionDeErrores, ConfiguracionDeErrores, EstadoDeErrores, Puesto } from './motor.ts';
import type { Ancho, Instruccion } from './programa.ts';
import type { EleccionDeProteccion } from './protecciones.ts';

const { iniciar, reducir, narrar, describir, siguiente, invariantes, examinar } = motorDeErrores;

const NADA: EleccionDeProteccion = { clase: 'nada' };
const ASAN: EleccionDeProteccion = { clase: 'sombra', cuarentena: true };
const MSAN: EleccionDeProteccion = { clase: 'valores' };
const TABLA: EleccionDeProteccion = { clase: 'generaciones', bits: 16, retira: true };
const CHERI: EleccionDeProteccion = { clase: 'capacidades', barrerCon: null };
const REVOCA: EleccionDeProteccion = { clase: 'capacidades', barrerCon: 32 };

const pide = (variable: string, bytes = 16): Instruccion => ({ tipo: 'pedir', variable, bytes });
const libera = (variable: string): Instruccion => ({ tipo: 'liberar', variable });
const copia = (a: string, de: string): Instruccion => ({ tipo: 'copiar', de, a });
const olvida = (variable: string): Instruccion => ({ tipo: 'olvidar', variable });
const texto = (variable: string, suyo: string): Instruccion => ({ tipo: 'texto', variable, texto: suyo });
const lee = (variable: string, desde = 0, ancho: Ancho = 1): Instruccion => ({
  tipo: 'leer',
  variable,
  desde,
  ancho,
});
const escribe = (variable: string, desde = 0, valor = 7, ancho: Ancho = 1): Instruccion => ({
  tipo: 'escribir',
  variable,
  desde,
  ancho,
  valor,
});
const enlaza = (en: string, desde: number, variable: string): Instruccion => ({
  tipo: 'enlazar',
  en,
  desde,
  variable,
});
const suelta = (variable: string): Instruccion => ({ tipo: 'soltar', variable });
const toma = (variable: string): Instruccion => ({ tipo: 'tomar', variable });
const ACABA: Instruccion = { tipo: 'terminar' };
const AVANZA: AccionDeErrores = { tipo: 'avanzar' };
const mete = (instruccion: Instruccion): AccionDeErrores => ({ tipo: 'ejecutar', instruccion });

const con = (
  protecciones: ConfiguracionDeErrores['protecciones'],
  ...programa: readonly Instruccion[]
): ConfiguracionDeErrores => ({ programa, protecciones });

/** Ejecuta el programa entero y devuelve lo que se cuenta en cada paso. */
function jugar(configuracion: ConfiguracionDeErrores): {
  readonly estado: EstadoDeErrores;
  readonly textos: readonly string[];
} {
  let estado = iniciar(configuracion);
  const textos: string[] = [];
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
    const paso = reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => narrar(suceso).texto));
    ({ estado } = paso);
  }
  return { estado, textos };
}
const alFinal = (
  protecciones: ConfiguracionDeErrores['protecciones'],
  ...programa: readonly Instruccion[]
): EstadoDeErrores => jugar(con(protecciones, ...programa)).estado;

describe('lo que lee el lector', () => {
  it('es lo que se revisó', async () => {
    const muestras = { 'cada-una-ve-lo-suyo': 8, libre: 4 };
    await expect(leerMesa(mesaDeErrores, muestras)).toMatchFileSnapshot('_pruebas/lectura.txt');
  });

  const VARIADO: readonly Instruccion[] = [
    pide('a', 13),
    pide('b'),
    pide('c'),
    texto('a', 'hola'),
    copia('v', 'b'),
    escribe('b', 0, 1, 4),
    enlaza('b', 8, 'c'),
    toma('b'),
    libera('b'),
    olvida('c'),
  ];

  it.each<[string, EleccionDeProteccion]>([
    ['nada', NADA],
    ['sombra', ASAN],
    ['valores', MSAN],
    ['generaciones', { clase: 'generaciones', bits: 1, retira: true }],
    ['capacidades', REVOCA],
  ])('también al examinar las piezas con %s', async (nombre, eleccion) => {
    const { estado, textos } = jugar(con([eleccion], ...VARIADO));
    const lineas = [...textos, '', ...leerPiezas(motorDeErrores, estado)];
    await expect(`${lineas.join('\n')}\n`).toMatchFileSnapshot(`_pruebas/piezas-${nombre}.txt`);
  });

  /** Situaciones raras, cada una con la protección en la que se ven. */
  it('y en los casos raros', async () => {
    const llena = [pide('a', 96), pide('b', 96), pide('c', 96)];
    const casos: readonly (readonly [string, EleccionDeProteccion, ...Instruccion[]])[] = [
      ['no queda sitio', NADA, ...llena, lee('c', 1)],
      ['doble liberación', NADA, pide('a'), libera('a'), libera('a'), pide('b'), pide('c'), libera('c')],
      ['un enlace pisado', NADA, pide('a'), libera('a'), escribe('a', 0, 255), pide('b'), pide('c')],
      ['una cabecera pisada', NADA, pide('a', 8), pide('b'), escribe('a', 8, 0), libera('b')],
      ['una cabecera con otro tamaño', NADA, pide('a', 8), pide('b'), escribe('a', 8, 24), libera('b')],
      ['pisar un bloque libre', NADA, pide('a', 8), pide('b'), libera('b'), escribe('a', 16)],
      ['pisar lo que no es de nadie', NADA, pide('a'), escribe('a', 16), lee('a', 16)],
      ['leer lo de otro', NADA, pide('a', 8), pide('b'), lee('a', 8), lee('a', 16)],
      ['leer lo de un bloque libre', NADA, pide('a', 8), pide('b'), libera('b'), lee('a', 16)],
      ['liberar un puntero nulo', NADA, pide('a'), olvida('a'), libera('a')],
      ['usar un puntero nulo', ASAN, pide('a'), olvida('a'), suelta('a')],
      ['doble liberación', ASAN, pide('a'), libera('a'), libera('a')],
      [
        'doble liberación sin cuarentena',
        { clase: 'sombra', cuarentena: false },
        pide('a'),
        libera('a'),
        libera('a'),
      ],
      ['sin cuarentena', { clase: 'sombra', cuarentena: false }, pide('a'), libera('a')],
      ['un bloque de un byte', ASAN, pide('a', 1), lee('a', 1)],
      ['una fuga', ASAN, pide('a'), olvida('a'), ACABA],
      [
        'tres fugas, una de ellas indirecta',
        ASAN,
        pide('a'),
        pide('b'),
        pide('c'),
        enlaza('a', 0, 'b'),
        olvida('a'),
        olvida('b'),
        olvida('c'),
        ACABA,
      ],
      [
        'dos fugas indirectas de una directa',
        ASAN,
        pide('a'),
        pide('b'),
        pide('c'),
        enlaza('a', 0, 'b'),
        enlaza('a', 8, 'c'),
        olvida('a'),
        olvida('b'),
        olvida('c'),
        ACABA,
      ],
      ['un byte sin valor', MSAN, pide('a'), lee('a', 3)],
      ['cuatro bytes sin valor', MSAN, pide('a'), lee('a', 4, 4)],
      ['delante de todo', MSAN, pide('a'), lee('a', -1)],
      ['un handle nulo', TABLA, pide('a'), olvida('a'), lee('a')],
      ['no quedan huecos', TABLA, pide('a'), pide('b'), pide('c'), pide('d'), pide('e')],
      ['no cabe en la casilla', TABLA, pide('a', 40)],
      ['salirse con una capacidad', CHERI, pide('a'), escribe('a', 16)],
      ['una capacidad anulada', REVOCA, pide('a'), pide('b'), libera('a'), libera('b'), libera('a')],
      [
        'un barrido que encuentra una copia guardada',
        REVOCA,
        pide('a', 32),
        pide('b', 32),
        enlaza('a', 0, 'b'),
        libera('b'),
      ],
      [
        'y otro que encuentra dos en el mismo sitio',
        REVOCA,
        pide('a', 32),
        pide('b', 32),
        enlaza('a', 0, 'b'),
        enlaza('a', 8, 'b'),
        libera('b'),
      ],
      ['copiar un puntero que ya no vale', ASAN, pide('a'), libera('a'), copia('b', 'a')],
      ['guardarlo en otro bloque', ASAN, pide('a'), pide('c'), libera('a'), enlaza('c', 0, 'a')],
      ['un puntero de 16 bytes', CHERI, pide('a'), enlaza('a', 8, 'a')],
      ['acabar bien', NADA, pide('a'), libera('a'), ACABA],
    ];
    const lineas = casos.flatMap(([nombre, eleccion, ...programa]) => {
      const { textos } = jugar(con([eleccion], ...programa));
      return [`${nombre} (${eleccion.clase})`, ...textos.slice(-4).map((una) => `  ${una}`)];
    });
    await expect(`${lineas.join('\n')}\n`).toMatchFileSnapshot('_pruebas/casos.txt');
  });
});

describe('el recorrido', () => {
  it('una línea se cuenta una vez, y después lo que pasa en cada protección que sigue en marcha', () => {
    const { textos } = jugar(con([NADA, ASAN], pide('a', 8), escribe('a', 8), escribe('a', 0)));
    expect(textos).toHaveLength(3 + 2 + 1 + 2);
    expect(textos[1]).toMatch(/^Sin protección\. `a` recibe/u);
    expect(textos.filter((una) => una.startsWith('AddressSanitizer'))).toHaveLength(2);
    expect(jugar(con([NADA], pide('a', 8))).textos[1]).toMatch(/^`a` recibe/u);
  });

  it('acaba en `return`, cuando paran todas o cuando no quedan líneas', () => {
    const casos = [
      [con([NADA], pide('a'), ACABA), 'El programa ya ha terminado'],
      [con([ASAN], pide('a'), escribe('a', 16), libera('a')), 'El programa ya está parado'],
      [con([NADA], pide('a')), 'No quedan líneas por ejecutar'],
    ] as const;
    for (const [configuracion, porque] of casos) {
      const { estado } = jugar(configuracion);
      expect(siguiente(estado)).toBeNull();
      expect(describir(AVANZA, estado)).toBe(porque);
      const { estado: igual, sucesos } = reducir(estado, AVANZA);
      expect(igual).toBe(estado);
      expect(sucesos.map((suceso) => narrar(suceso).texto)).toEqual([`${porque}.`]);
    }
  });

  it('si una para, las otras siguen, y la parada no cambia más', () => {
    const programa = [pide('a'), escribe('a', 16), escribe('a', 0), libera('a')];
    const { puestos } = alFinal([ASAN, NADA], ...programa);
    expect(puestos.map(({ parado, respuestas }) => [parado, respuestas.map(({ linea }) => linea)])).toEqual([
      [true, [2]],
      [false, []],
    ]);
    expect(puestos[0]).toEqual(alFinal([ASAN], ...programa.slice(0, 2)).puestos[0]);
  });

  it('una negativa se apunta y el programa sigue', () => {
    const { puestos } = alFinal([TABLA], pide('a'), libera('a'), lee('a'), lee('a'), pide('a'));
    expect(puestos[0]?.respuestas.map(({ linea }) => linea)).toEqual([3, 4]);
    expect(puestos[0]?.parado).toBe(false);
  });

  it('al acabar, la tabla dice cuántas veces se ha negado, y las demás, que nadie ha avisado', () => {
    const alAcabar = (...programa: readonly Instruccion[]) =>
      jugar(con([NADA, TABLA], ...programa, ACABA)).textos.slice(-2);
    const [nada, tabla] = alAcabar(pide('a'), libera('a'), lee('a'), lee('a'));
    expect(nada).toBe('Sin protección. El programa acaba y nadie ha avisado de nada.');
    expect(tabla).toBe('Handles con generación. El programa acaba. La tabla se ha negado 2 veces.');
    expect(alAcabar(pide('a'), libera('a'), lee('a'))[1]).toContain('se ha negado 1 vez.');
    expect(alAcabar(pide('a'), libera('a'))[1]).toContain('nadie ha avisado de nada');
  });

  it('no mirar si `malloc` ha fallado es un error del programa, y se ve donde no queda sitio', () => {
    const llena = [pide('a', 96), pide('b', 96), pide('c', 96)];
    const faltas = (eleccion: EleccionDeProteccion, ...programa: readonly Instruccion[]) =>
      alFinal([eleccion], ...programa).faltas;
    const sinMirar = [{ linea: 4, falta: 'malloc-sin-mirar' }];
    expect(faltas(NADA, ...llena, escribe('c'))).toEqual(sinMirar);
    expect(faltas(CHERI, ...llena, escribe('c'))).toEqual(sinMirar);
    expect(faltas(ASAN, ...llena, escribe('c'))).toEqual([]);
    expect(faltas(NADA, ...llena, libera('c'))).toEqual([]);
    expect(faltas(TABLA, pide('a', 40), escribe('a'))).toEqual([{ linea: 2, falta: 'malloc-sin-mirar' }]);
    expect(faltas(TABLA, pide('a', 40), pide('a', 40))).toEqual([]);
    expect(faltas(NADA, pide('a'), olvida('a'), escribe('a'))).toEqual([{ linea: 3, falta: 'puntero-nulo' }]);
  });

  it('dar por hecho que un puntero mide 8 bytes también, y se ve en CHERI', () => {
    const dos = [pide('a'), enlaza('a', 0, 'a'), enlaza('a', 8, 'a')];
    expect(alFinal([NADA, CHERI], ...dos).faltas).toEqual([{ linea: 3, falta: 'puntero-de-8' }]);
    expect(alFinal([NADA, ASAN, MSAN, TABLA], ...dos).faltas).toEqual([]);
    expect(alFinal([CHERI], pide('a', 32), ...dos.slice(1)).faltas).toEqual([]);
    expect(alFinal([CHERI], pide('a', 8), enlaza('a', 8, 'a')).faltas).toEqual([
      { linea: 2, falta: 'fuera-del-bloque' },
    ]);
  });

  it('puede empezar con líneas ya hechas', () => {
    const programa = [pide('a'), libera('a'), lee('a')];
    const { hechas, faltas } = iniciar({ ...con([NADA], ...programa), yaHechas: 2 });
    expect(hechas).toBe(2);
    expect(faltas).toEqual([]);
    expect(alFinal([NADA], ...programa).faltas).toEqual([{ linea: 3, falta: 'uso-tras-liberar' }]);
  });
});

describe('lo que puede hacer el lector', () => {
  const empezado = reducir(iniciar(con([NADA, ASAN], pide('a'), libera('a'))), AVANZA).estado;

  it('su línea se ejecuta ya, y el programa sigue después por donde iba', () => {
    const { estado, sucesos } = reducir(empezado, mete(escribe('a', 0)));
    expect(estado.programa.map(({ numero, tipo }) => [numero, tipo])).toEqual([
      [1, 'pedir'],
      [3, 'escribir'],
      [2, 'liberar'],
    ]);
    expect(estado.hechas).toBe(2);
    expect(sucesos).toHaveLength(3);
    expect(describir(AVANZA, estado)).toBe('Ejecutar `free(a);`');
    expect(describir(mete(libera('a')), estado)).toBe('Ejecutar `free(a);`');
  });

  it.each<[string, readonly Instruccion[]]>([
    ['entero', [pide('a')]],
    ['a medias', [pide('a', 5)]],
  ])('no lleva la cuenta de un bloque que empieza por un puntero %s', (_, antes) => {
    const { estado } = jugar(con([NADA], ...antes, enlaza('a', 0, 'a')));
    for (const una of [toma('a'), suelta('a')]) {
      expect(describir(mete(una), estado)).toBe(
        'El bloque de `a` no lleva ninguna cuenta: en sus 4 primeros bytes hay parte de un puntero',
      );
    }
  });

  it('con todo parado o terminado ya no puede meter nada', () => {
    const { estado } = jugar(con([ASAN], pide('a'), escribe('a', 16)));
    const { estado: igual, sucesos } = reducir(estado, mete(libera('a')));
    expect(igual).toBe(estado);
    expect(sucesos).toEqual([{ tipo: 'no-procede', porque: 'El programa ya está parado' }]);
    expect(describir(mete(libera('a')), estado)).toBe('El programa ya está parado');
  });

  it('sí puede cuando solo se han acabado las líneas', () => {
    const { estado } = jugar(con([NADA], pide('a')));
    expect(reducir(estado, mete(libera('a'))).estado.hechas).toBe(2);
  });

  it.each<[Instruccion]>([
    [pide('a', 0)],
    [pide('a', 97)],
    [pide('a', 1.5)],
    [pide('Mal')],
    [pide('')],
    [pide('demasiadolargo')],
    [copia('b', 'nueva')],
    [copia('Mal', 'a')],
    [libera('nueva')],
    [enlaza('a', 0, 'nueva')],
    [enlaza('nueva', 0, 'a')],
    [enlaza('a', 0, 'Mal')],
    [enlaza('a', 4, 'a')],
    [escribe('a', 3, 1, 2)],
    [escribe('a', -17)],
    [escribe('a', 128)],
    [escribe('a', 0, 256)],
    [escribe('a', 0, -1)],
    [escribe('a', 0, 0.5)],
    [lee('a', 0.5)],
    [texto('a', 'ñandú')],
    [texto('a', 'a'.repeat(41))],
    [toma('a')],
  ])('dice por qué no: %j', (instruccion) => {
    const { estado, sucesos } = reducir(empezado, mete(instruccion));
    expect(estado).toBe(empezado);
    expect(sucesos).toHaveLength(1);
    expect(sucesos.map((suceso) => narrar(suceso).texto).join('')).toMatchSnapshot();
    expect(describir(mete(instruccion), empezado)).not.toMatch(/^Ejecutar/u);
  });

  it.each<[Instruccion]>([
    [pide('a', 96)],
    [pide('b1', 1)],
    [copia('nueva', 'a')],
    [olvida('nueva')],
    [escribe('a', -16)],
    [escribe('a', 127)],
    [escribe('a', 0, 255)],
    [escribe('a', 124, 2 ** 32 - 1, 4)],
    [enlaza('a', 120, 'a')],
    [texto('a', 'a'.repeat(40))],
    [texto('a', '')],
    [ACABA],
  ])('deja lo que está justo en el borde: %j', (instruccion) => {
    expect(describir(mete(instruccion), empezado)).toMatch(/^Ejecutar/u);
    expect(reducir(empezado, mete(instruccion)).estado.hechas).toBe(2);
  });
});

describe('lo que siempre se cumple', () => {
  const [unDueno, sombra, handles, sinErrores] = invariantes;
  const cambiarPuesto = (estado: EstadoDeErrores, cambiar: (puesto: Puesto) => Puesto): EstadoDeErrores => ({
    ...estado,
    puestos: estado.puestos.map(cambiar),
  });

  it('en un programa sin errores, todo, y todo se exige', () => {
    const estado = alFinal(
      [NADA, ASAN, MSAN, TABLA, REVOCA],
      pide('a'),
      pide('b'),
      libera('a'),
      pide('c'),
      escribe('c'),
    );
    for (const { seCumple, exigible } of invariantes) {
      expect(seCumple(estado)).toBe(true);
      expect(exigible?.(estado) ?? true).toBe(true);
    }
  });

  it.each<[EleccionDeProteccion]>([[NADA], [MSAN], [CHERI]])(
    'una doble liberación rompe el reparto con %j, y se exige hasta que un byte tiene dos dueños',
    (eleccion) => {
      const doble = [pide('a'), libera('a'), libera('a')];
      const roto = alFinal([eleccion], ...doble);
      expect([unDueno?.exigible?.(roto), unDueno?.seCumple(roto)]).toEqual([true, true]);
      const uno = alFinal([eleccion], ...doble, pide('b'));
      expect([unDueno?.exigible?.(uno), unDueno?.seCumple(uno)]).toEqual([true, true]);
      const dos = alFinal([eleccion], ...doble, pide('b'), pide('c'));
      expect([unDueno?.exigible?.(dos), unDueno?.seCumple(dos)]).toEqual([false, false]);
    },
  );

  it('un enlace que lleva fuera estropea la lista, pero todavía nadie comparte un byte', () => {
    const estado = alFinal([NADA], pide('a'), libera('a'), escribe('a', 0, 255));
    expect([unDueno?.exigible?.(estado), unDueno?.seCumple(estado)]).toEqual([true, true]);
  });

  it('aunque la lista vuelva a parecer sana, un sitio puede estar ya repetido', () => {
    // Por `b`, que ya está libre, se escribe un enlace que lleva al bloque de `a`. El segundo `malloc` lo entrega otra vez.
    const estado = alFinal(
      [NADA],
      pide('b'),
      pide('a'),
      libera('b'),
      enlaza('b', 0, 'a'),
      pide('b'),
      pide('c'),
    );
    expect([unDueno?.exigible?.(estado), unDueno?.seCumple(estado)]).toEqual([false, false]);
  });

  it('dos bloques pegados no se pisan; si uno mide un byte más, sí', () => {
    const estado = alFinal([MSAN], pide('a'), pide('b'));
    expect(unDueno?.seCumple(estado)).toBe(true);
    const largo = cambiarPuesto(estado, (puesto) =>
      puesto.memoria.clase === 'valores'
        ? {
            ...puesto,
            memoria: {
              clase: 'valores',
              estado: {
                ...puesto.memoria.estado,
                reparto: puesto.memoria.estado.reparto.map((uno) => ({ ...uno, bytes: 17 })),
              },
            },
          }
        : puesto,
    );
    expect(unDueno?.seCumple(largo)).toBe(false);
  });

  it('la sombra que no coincide con los bloques se nota', () => {
    const estado = alFinal([ASAN], pide('a', 13), pide('b', 60), libera('b'));
    expect(sombra?.seCumple(estado)).toBe(true);
    // Un trozo con dos dueños: la sombra dice lo del primero, y al segundo no le vale.
    const doble = cambiarPuesto(estado, (puesto) =>
      puesto.memoria.clase === 'sombra'
        ? {
            ...puesto,
            memoria: {
              clase: 'sombra',
              estado: {
                ...puesto.memoria.estado,
                bloques: puesto.memoria.estado.bloques.flatMap((uno) => [uno, { ...uno, bytes: 12 }]),
              },
            },
          }
        : puesto,
    );
    expect(sombra?.seCumple(doble)).toBe(false);
  });

  it('un contador que da la vuelta hace pasar un handle viejo por nuevo', () => {
    const vuelta = [pide('a'), copia('v', 'a'), libera('a'), pide('b'), libera('b')];
    const unBit: EleccionDeProteccion = { clase: 'generaciones', bits: 1, retira: false };
    const antes = alFinal([unBit], ...vuelta.slice(0, 4));
    expect([handles?.exigible?.(antes), handles?.seCumple(antes)]).toEqual([true, true]);
    const roto = alFinal([unBit], ...vuelta, pide('c'));
    expect([handles?.exigible?.(roto), handles?.seCumple(roto)]).toEqual([false, false]);
    const retirado = alFinal([{ ...unBit, retira: true }], ...vuelta, pide('c'));
    expect([handles?.exigible?.(retirado), handles?.seCumple(retirado)]).toEqual([true, true]);
  });

  it('un programa que se ha parado se queda con los handles que tenía', () => {
    // `a[-4]` cae antes de la tabla y la para. Lo que el programa habría hecho después ya no la cambia.
    const estado = alFinal([TABLA], pide('a'), pide('b'), escribe('a', -4), copia('a', 'b'));
    expect(estado.puestos.map(({ parado }) => parado)).toEqual([true]);
    expect([handles?.exigible?.(estado), handles?.seCumple(estado)]).toEqual([true, true]);
  });

  it('pararse sin que haya ningún error sería un fallo de la mesa', () => {
    const estado = alFinal([NADA], pide('a'));
    const parado = cambiarPuesto(estado, (puesto) => ({ ...puesto, parado: true }));
    expect(sinErrores?.seCumple(parado)).toBe(false);
    expect(sinErrores?.seCumple({ ...parado, faltas: [{ linea: 1, falta: 'fuga' }] })).toBe(true);
  });
});

describe('la escena libre', () => {
  it('propone algo que existe: hay errores que solo ve una de las cuatro', () => {
    const ven = (...programa: readonly Instruccion[]) =>
      alFinal([ASAN, MSAN, TABLA, REVOCA], ...programa).puestos.flatMap(({ memoria, respuestas }) =>
        respuestas.length === 0 ? [] : [memoria.clase],
      );
    expect(ven(pide('a'), lee('a'))).toEqual(['valores']);
    expect(ven(pide('a'), pide('b'), escribe('a', 32))).toEqual(['capacidades']);
    expect(ven(pide('a'), olvida('a'), ACABA)).toEqual(['sombra']);
  });
});

describe('las escenas', () => {
  it('ejecutan todas sus líneas o se paran antes, y ninguna espera de más', () => {
    for (const { id, configuracion, horizonte } of escenariosDeErrores.slice(0, -1)) {
      expect([id, configuracion.programa.length]).toEqual([id, horizonte]);
    }
  });

  it('cada línea que se señala existe como pieza', () => {
    const { estado } = jugar(con([NADA], pide('a'), libera('a'), lee('a')));
    expect(examinar(estado, 'programa/3')?.cifras).toEqual([
      { nombre: 'Según C', valor: 'Uso tras liberar', categoria: 'norma' },
    ]);
    expect(examinar(estado, 'programa/4')).toBeNull();
    expect(examinar(estado, 'nadie')).toBeNull();
  });

  it('en CHERI, un puntero guardado se ve en sus dos mitades, con etiqueta o sin ella', () => {
    const guarda = [pide('a', 32), pide('b', 32), enlaza('a', 8, 'b')];
    const mitades = (...programa: readonly Instruccion[]) => {
      const estado = alFinal([REVOCA], ...programa);
      return [8, 16, 24].map((byte) => examinar(estado, `capacidades/trozo/16/${byte}`)?.explicacion);
    };
    const puntero = (mitad: string, etiqueta: string) =>
      `Es la ${mitad} mitad de un puntero guardado, que aquí mide 16 bytes. Su etiqueta va aparte, y ${etiqueta}.`;
    expect(mitades(...guarda)).toEqual([
      'Datos del programa.',
      puntero('primera', 'la tiene'),
      puntero('segunda', 'la tiene'),
    ]);
    expect(mitades(...guarda, libera('b'))).toEqual([
      'Datos del programa.',
      puntero('primera', 'se la han quitado'),
      puntero('segunda', 'se la han quitado'),
    ]);
  });
});
