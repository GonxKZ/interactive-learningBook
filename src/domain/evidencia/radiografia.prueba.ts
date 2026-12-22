import { describe, expect, it } from 'vitest';
import type { CapaDeRayosX, ManifiestoDeRayosX, NotaDeRayosX, RayosX, Tramo } from './evidencia.ts';
import { defectosDeRadiografia, radiografia, seTocan } from './radiografia.ts';
import type { CarpetaDeRadiografia } from './radiografia.ts';
import { textoDeTramo } from './trozo.ts';

const codigo = `int suma(int a, int b) {
    return a + b;
}
// region: resta
int resta(int a, int b) {

    return a - b;
}
// endregion
`;
const tramo = (linea: number, columna: number, columnaFinal: number): Tramo => ({
  linea,
  columna,
  lineaFinal: linea,
  columnaFinal,
});
const SUMA = tramo(2, 12, 17);
const RESTA = tramo(7, 12, 17);
const ensamblador: CapaDeRayosX = {
  id: 'o2',
  profundidad: 'ensamblador',
  variante: 'x86-64 · GCC 15.2 · -O2',
  gramatica: 'asm',
  procedencia: { clase: 'generada', orden: 'gcc -O2 -S -o - suma.c' },
  lineas: [
    { texto: 'suma:', origenes: [tramo(1, 1, 23)] },
    { texto: '\tleal\t(%rdi,%rsi), %eax', origenes: [SUMA] },
    { texto: '\tret', origenes: [tramo(3, 1, 2)] },
    { texto: '\tmovl\t%edi, %eax', origenes: [RESTA] },
    { texto: '\tsubl\t%esi, %eax', origenes: [RESTA] },
    { texto: '\tret', origenes: [tramo(8, 1, 2)] },
  ],
};
const manifiesto: ManifiestoDeRayosX = {
  id: 'rx-suma',
  titulo: 'Una suma',
  archivo: 'suma.c',
  capas: [{ id: 'o2', genera: 'ensamblador', opciones: '-O2' }],
};
const generado: RayosX = {
  id: 'rx-suma',
  huella: 'ahora',
  huellas: { manifiesto: 'm', archivos: [{ nombre: 'suma.c', huella: 's' }] },
  generado: '2026-12-22T00:00:00.000Z',
  herramientas: { gcc: '15.2.0' },
  capas: [ensamblador],
};

function carpeta(
  enManifiesto: Partial<ManifiestoDeRayosX> = {},
  resto: Partial<Omit<CarpetaDeRadiografia, 'manifiesto'>> = {},
): CarpetaDeRadiografia {
  return {
    id: 'rx-suma',
    presentes: ['manifiesto.json', 'suma.c', 'capas.json'],
    codigo,
    capas: { estado: 'leido', valor: generado },
    huella: { valor: 'ahora', fuentes: { manifiesto: 'm', archivos: [{ nombre: 'suma.c', huella: 's' }] } },
    nombresDeLaMaquina: ['ana'],
    ...resto,
    manifiesto: { ...manifiesto, ...enManifiesto },
  };
}
const nota = (resto: Partial<NotaDeRayosX>): NotaDeRayosX => ({
  capa: 'o2',
  contiene: 'leal',
  texto: 'Suma sin tocar las banderas.',
  ...resto,
});
const conNotas = (...notas: Partial<NotaDeRayosX>[]): CarpetaDeRadiografia =>
  carpeta({ notas: notas.map(nota) });
const lineasDe = (una: CarpetaDeRadiografia, id: string): CapaDeRayosX['lineas'] =>
  radiografia(una)?.capas.find((capa) => capa.id === id)?.lineas ?? [];

describe('lo guardado', () => {
  it('unas capas al día no tienen defectos', () => {
    expect(defectosDeRadiografia(carpeta())).toEqual([]);
  });

  it('primero se arregla el manifiesto', () => {
    expect(defectosDeRadiografia(carpeta({ id: 'rx-otra' }, { capas: { estado: 'falta' } }))).toEqual([
      'el manifiesto dice «rx-otra», pero la carpeta se llama «rx-suma»',
    ]);
    expect(
      defectosDeRadiografia(carpeta({}, { codigo: null, huella: null, presentes: ['manifiesto.json'] })),
    ).toEqual(['falta «suma.c», el archivo que declara el manifiesto']);
  });

  it('dice qué orden genera lo que falta y lo que no se puede leer', () => {
    expect(defectosDeRadiografia(carpeta({}, { capas: { estado: 'falta' } }))).toEqual([
      'falta capas.json: genéralo con «pnpm rayosx rx-suma»',
    ]);
    expect(
      defectosDeRadiografia(carpeta({}, { capas: { estado: 'ilegible', motivo: 'capas.0: falta' } })),
    ).toEqual(['capas.json no se puede leer (capas.0: falta): vuelve a generarlo con «pnpm rayosx rx-suma»']);
  });

  it('las capas de otros rayos X no valen', () => {
    const ajeno: RayosX = { ...generado, id: 'rx-resta' };
    expect(defectosDeRadiografia(carpeta({}, { capas: { estado: 'leido', valor: ajeno } }))).toEqual([
      'capas.json es de «rx-resta»: vuelve a generarlo con «pnpm rayosx rx-suma»',
    ]);
  });

  it('si el código ha cambiado, dice qué ha cambiado', () => {
    const fuentes = { manifiesto: 'm', archivos: [{ nombre: 'suma.c', huella: 'otra' }] };
    expect(defectosDeRadiografia(carpeta({}, { huella: { valor: 'después', fuentes } }))).toEqual([
      'capas.json es de una versión anterior (ha cambiado suma.c): vuelve a generarlo con «pnpm rayosx rx-suma»',
    ]);
    const { huellas: _, ...sinHuellas } = generado;
    expect(
      defectosDeRadiografia(
        carpeta({}, { huella: { valor: 'después', fuentes }, capas: { estado: 'leido', valor: sinHuellas } }),
      ),
    ).toEqual([
      'capas.json es de una versión anterior (ha cambiado el manifiesto o el archivo de la construcción): vuelve a generarlo con «pnpm rayosx rx-suma»',
    ]);
  });

  it('una capa sin nada que leer no se enseña', () => {
    for (const lineas of [[], [{ texto: '', origenes: [] }]]) {
      const valor = { ...generado, capas: [ensamblador, { ...ensamblador, id: 'o3', lineas }] };
      expect(defectosDeRadiografia(carpeta({}, { capas: { estado: 'leido', valor } }))).toEqual([
        'capas.json trae vacía la capa «o3»: vuelve a generarlo con «pnpm rayosx rx-suma»',
      ]);
    }
  });

  it('no puede llevar el nombre de quien lo generó, y lo dice una vez', () => {
    const lineas = [
      { texto: '.string "hola, ana"', origenes: [] },
      { texto: '.string "adiós, ana"', origenes: [] },
    ];
    const delator: RayosX = { ...generado, capas: [{ ...ensamblador, lineas }] };
    expect(defectosDeRadiografia(carpeta({}, { capas: { estado: 'leido', valor: delator } }))).toEqual([
      'capas.json guarda el nombre «ana», que es de esta máquina: vuelve a generarlo con «pnpm rayosx rx-suma»',
    ]);
  });
});

describe('las notas del autor', () => {
  it('encuentran su línea por lo que dice, aunque el compilador separe con tabuladores', () => {
    const una = conNotas({ contiene: 'leal (%rdi,%rsi)', sigueEn: ['termino:entero'] });
    expect(defectosDeRadiografia(una)).toEqual([]);
    expect(lineasDe(una, 'o2')).toEqual([
      ensamblador.lineas[0],
      { ...ensamblador.lineas[1], nota: 'Suma sin tocar las banderas.', sigueEn: ['termino:entero'] },
      ...ensamblador.lineas.slice(2),
    ]);
  });

  it('no parten un número por la mitad, ni por delante ni por detrás', () => {
    const conLinea = (texto: string, contiene: string): boolean => {
      const capa = { ...ensamblador, lineas: [{ texto, origenes: [SUMA] }] };
      return (
        defectosDeRadiografia(
          carpeta(
            { notas: [nota({ contiene })] },
            { capas: { estado: 'leido', valor: { ...generado, capas: [capa] } } },
          ),
        ).length === 0
      );
    };
    expect(conLinea('\taddl\t$12, %eax', 'addl $1')).toBe(false);
    expect(conLinea('\taddl\t$12, %eax', '2, %eax')).toBe(false);
    expect(conLinea('\taddl\t$12, %eax', 'addl $12')).toBe(true);
    expect(conLinea('\tpxor\t%xmm10, %xmm1', '%xmm1')).toBe(true);
    expect(conLinea('\tpxor\t%xmm10, %xmm0', '%xmm1')).toBe(false);
    expect(conLinea('\tandl\t$0x1f, %eax', '$0x1')).toBe(false);
    expect(conLinea('  %m = fmul double %a, 1.5', 'double %a, 1')).toBe(false);
    // Una palabra sí se puede dejar a medias.
    expect(conLinea('\tmovslq\t%edi, %rax', 'mov')).toBe(true);
  });

  it('sin enlaces, la línea no los inventa', () => {
    expect(lineasDe(conNotas({}), 'o2')[1]).toEqual({
      ...ensamblador.lineas[1],
      nota: 'Suma sin tocar las banderas.',
    });
  });

  it('«de» se queda con las líneas que salen de ese trozo', () => {
    const una = conNotas({ contiene: '%eax', de: 'a + b' });
    expect(defectosDeRadiografia(una)).toEqual([]);
    expect(lineasDe(una, 'o2').map((linea) => linea.nota !== undefined)).toEqual([
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
  });

  it('si ninguna línea lo dice, enseña las que hay', () => {
    expect(defectosDeRadiografia(conNotas({ contiene: 'addl', de: 'a - b' }))).toEqual([
      'la nota de «addl» no encuentra su línea en la capa «o2»: ninguna que sale de «a - b» lo dice (las que hay son «movl %edi, %eax», «subl %esi, %eax»)',
    ]);
    expect(defectosDeRadiografia(conNotas({ contiene: 'addl', de: 'int resta' }))).toEqual([
      'la nota de «addl» no encuentra su línea en la capa «o2»: ninguna que sale de «int resta» lo dice (no sale ninguna de ahí)',
    ]);
  });

  it('y si lo dice una línea que sale de otro sitio, dice de cuál', () => {
    expect(defectosDeRadiografia(conNotas({ contiene: 'leal', de: 'a - b' }))).toEqual([
      'la nota de «leal» no encuentra su línea en la capa «o2»: ninguna que sale de «a - b» lo dice (las que hay son «movl %edi, %eax», «subl %esi, %eax»; sí lo dice «leal (%rdi,%rsi), %eax», que sale de «a + b»)',
    ]);
    const largo = 'int f(void) {\n  return uno + dos + tres + cuatro + cinco + seis + siete + ocho;\n}\n';
    const lineas = [
      { texto: 'add 1', origenes: [{ linea: 1, columna: 13, lineaFinal: 3, columnaFinal: 2 }] },
      ...[2, 3, 4].map((numero) => ({ texto: `add ${String(numero)}`, origenes: [] })),
    ];
    const valor: RayosX = { ...generado, capas: [{ ...ensamblador, lineas }] };
    expect(
      defectosDeRadiografia(
        carpeta(
          { notas: [nota({ contiene: 'add', de: 'int f' })] },
          { codigo: largo, capas: { estado: 'leido', valor } },
        ),
      ),
    ).toEqual([
      'la nota de «add» no encuentra su línea en la capa «o2»: ninguna que sale de «int f» lo dice (no sale ninguna de ahí; sí lo dice «add 1», que sale de «{ return uno + dos + tres + cuatro + cinco + seis…»; sí lo dice «add 2», que no se sabe de dónde sale; sí lo dice «add 3», que no se sabe de dónde sale)',
    ]);
  });

  it('enseña seis como mucho', () => {
    const lineas = [1, 2, 3, 4, 5, 6, 7, 8].map((numero) => ({
      texto: `nop ${String(numero)}`,
      origenes: [],
    }));
    const largas: RayosX = { ...generado, capas: [{ ...ensamblador, lineas }] };
    expect(
      defectosDeRadiografia(
        carpeta({ notas: [nota({ contiene: 'addl' })] }, { capas: { estado: 'leido', valor: largas } }),
      ),
    ).toEqual([
      'la nota de «addl» no encuentra su línea en la capa «o2»: ninguna lo dice (las que hay son «nop 1», «nop 2», «nop 3», «nop 4», «nop 5», «nop 6» y 2 más)',
    ]);
  });

  it('si lo dicen dos, pide más', () => {
    expect(defectosDeRadiografia(conNotas({ contiene: '%eax', de: 'a - b' }))).toEqual([
      'la nota de «%eax» puede ser de 2 líneas de la capa «o2» («movl %edi, %eax», «subl %esi, %eax»): alarga «contiene» hasta que solo encaje una',
    ]);
    expect(defectosDeRadiografia(conNotas({ contiene: 'ret' }))).toEqual([
      'la nota de «ret» puede ser de 2 líneas de la capa «o2» («ret», «ret»): alarga «contiene» o di de dónde sale con «de» hasta que solo encaje una',
    ]);
  });

  it('dos notas en una línea se juntan en una', () => {
    expect(defectosDeRadiografia(conNotas({ contiene: 'leal' }, { contiene: '%rdi' }))).toEqual([
      'las notas de «leal» y de «%rdi» caen en la misma línea de la capa «o2»: júntalas en una',
    ]);
  });

  it('también se puede anotar el propio código', () => {
    const una = conNotas({ capa: 'fuente', contiene: 'a + b' });
    expect(defectosDeRadiografia(una)).toEqual([]);
    expect(lineasDe(una, 'fuente')[1]?.nota).toBe('Suma sin tocar las banderas.');
    expect(lineasDe(una, 'o2').every((linea) => linea.nota === undefined)).toBe(true);
  });
});

describe('la radiografía completa', () => {
  it('empieza por el código, cada línea con su sitio y sin sus márgenes', () => {
    const fuente = radiografia(carpeta())?.capas[0];
    expect(fuente).toMatchObject({
      id: 'fuente',
      profundidad: 'fuente',
      variante: 'suma.c',
      gramatica: 'c',
      procedencia: { clase: 'generada', orden: 'cat suma.c' },
    });
    expect(fuente?.lineas).toHaveLength(9);
    expect(fuente?.lineas.map(({ origenes }) => origenes.map((uno) => textoDeTramo(codigo, uno)))[1]).toEqual(
      ['return a + b;'],
    );
    expect(fuente?.lineas[5]).toEqual({ texto: '', origenes: [] });
    expect(fuente?.lineas[1]).toEqual({ texto: '    return a + b;', origenes: [tramo(2, 5, 18)] });
  });

  it('de una región, solo sus líneas, con el sitio que tienen en el archivo', () => {
    const lineas = lineasDe(carpeta({ region: 'resta' }), 'fuente');
    expect(lineas.map(({ texto }) => texto)).toEqual([
      'int resta(int a, int b) {',
      '',
      '    return a - b;',
      '}',
    ]);
    expect(lineas[2]?.origenes).toEqual([tramo(7, 5, 18)]);
  });

  it('las capas van de la más cercana al código a la más honda', () => {
    const cita = { recurso: 'iso-c23', lugar: '§6.5.7' };
    const una = carpeta({
      explicadas: [
        {
          id: 'puertos',
          explica: 'maquina',
          variante: 'Zen 5',
          categoria: 'implementacion',
          cita,
          lineas: [{ texto: 'Una suma cabe en cualquiera de las unidades de enteros.' }],
        },
        {
          id: 'norma',
          explica: 'semantica',
          variante: 'C23 · 6.5.7',
          categoria: 'norma',
          cita,
          lineas: [{ texto: 'Los dos son int.', en: 'a + b', sigueEn: ['termino:entero'] }],
        },
      ],
    });
    const completa = radiografia(una);
    expect(completa?.capas.map(({ id }) => id)).toEqual(['fuente', 'norma', 'o2', 'puertos']);
    expect(completa?.capas[1]).toEqual({
      id: 'norma',
      profundidad: 'semantica',
      variante: 'C23 · 6.5.7',
      gramatica: 'texto',
      procedencia: { clase: 'explicada', categoria: 'norma', cita },
      lineas: [{ texto: 'Los dos son int.', origenes: [SUMA], sigueEn: ['termino:entero'] }],
    });
    expect(completa?.capas[3]?.lineas).toEqual([
      { texto: 'Una suma cabe en cualquiera de las unidades de enteros.', origenes: [] },
    ]);
    expect(completa).toMatchObject({ id: 'rx-suma', huella: 'ahora', herramientas: { gcc: '15.2.0' } });
  });

  it('sin capas o sin código no hay nada que enseñar', () => {
    expect(radiografia(carpeta({}, { capas: { estado: 'falta' } }))).toBeNull();
    expect(radiografia(carpeta({}, { codigo: null }))).toBeNull();
  });
});

describe('dos trozos se tocan si comparten una letra', () => {
  const largo: Tramo = { linea: 2, columna: 5, lineaFinal: 4, columnaFinal: 3 };
  it.each([
    [tramo(2, 1, 5), false],
    [tramo(2, 1, 6), true],
    [tramo(3, 1, 2), true],
    [tramo(4, 2, 9), true],
    [tramo(4, 3, 9), false],
    [tramo(1, 1, 90), false],
    [tramo(5, 1, 2), false],
  ])('%o: %s', (otro, esperado) => {
    expect(seTocan(largo, otro)).toBe(esperado);
    expect(seTocan(otro, largo)).toBe(esperado);
  });
});
