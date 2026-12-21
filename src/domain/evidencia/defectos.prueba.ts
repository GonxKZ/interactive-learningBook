import { describe, expect, it } from 'vitest';
import {
  defectosDeEjemplo,
  describirDesenlace,
  describirExpectativa,
  esCarpetaDeCapitulo,
} from './defectos.ts';
import type { CarpetaDeEjemplo } from './defectos.ts';
import type {
  HuellasDeFuentes,
  ManifiestoDeEjemplo,
  ResultadoDeEjemplo,
  ResultadoDePaso,
} from './evidencia.ts';

const fuentes: HuellasDeFuentes = { manifiesto: 'm1', archivos: [{ nombre: 'colgante.c', huella: 'c1' }] };

const manifiesto: ManifiestoDeEjemplo = {
  id: 'ambito-y-vida/colgante',
  titulo: 'Un puntero a una variable que ya no existe',
  archivos: ['colgante.c'],
  pasos: [
    {
      id: 'gcc',
      titulo: 'GCC sin optimizar',
      orden: 'gcc -O0 colgante.c -o c && ./c',
      espera: { clase: 'muere-por', senal: 'SIGSEGV' },
    },
  ],
  determinista: true,
};

const paso: ResultadoDePaso = {
  id: 'gcc',
  orden: 'gcc -O0 colgante.c -o c && ./c',
  codigoDeSalida: null,
  senal: 'SIGSEGV',
  salida: '',
  errores: 'bash: line 1: ‹pid› Segmentation fault      ./c\n',
};

const resultado: ResultadoDeEjemplo = {
  id: 'ambito-y-vida/colgante',
  huella: 'h1',
  huellas: fuentes,
  ejecutado: '2026-12-16T03:00:00.000Z',
  herramientas: { gcc: '15.2.0' },
  pasos: [paso],
};

const carpeta: CarpetaDeEjemplo = {
  id: 'ambito-y-vida/colgante',
  manifiesto,
  presentes: ['colgante.c', 'manifiesto.json', 'resultados.json'],
  resultado: { estado: 'leido', valor: resultado },
  huella: { valor: 'h1', fuentes },
  nombresDeLaMaquina: ['ana', 'portatil-7'],
};

const defectos = (cambio: Partial<CarpetaDeEjemplo>): readonly string[] =>
  defectosDeEjemplo({ ...carpeta, ...cambio });
const conResultado = (cambio: Partial<ResultadoDeEjemplo>): readonly string[] =>
  defectos({ resultado: { estado: 'leido', valor: { ...resultado, ...cambio } } });
const conPaso = (cambio: Partial<ResultadoDePaso>): readonly string[] =>
  conResultado({ pasos: [{ ...paso, ...cambio }] });

describe('un ejemplo en regla', () => {
  it('no tiene defectos', () => {
    expect(defectos({})).toEqual([]);
  });

  it('una subcarpeta de archivos declarados también vale', () => {
    expect(
      defectos({
        manifiesto: { ...manifiesto, archivos: ['src/main.rs', 'Cargo.toml'] },
        presentes: ['Cargo.toml', 'manifiesto.json', 'resultados.json', 'src/main.rs'],
      }),
    ).toEqual([]);
  });
});

describe('la carpeta y el manifiesto', () => {
  it('el identificador tiene que ser el de la carpeta', () => {
    expect(defectos({ manifiesto: { ...manifiesto, id: 'ambito-y-vida/otro' } })).toEqual([
      'el manifiesto dice que es «ambito-y-vida/otro», pero está en la carpeta de «ambito-y-vida/colgante»',
    ]);
  });

  it('los nombres de las carpetas son estables', () => {
    const enCarpeta = (id: `${string}/${string}`): Partial<CarpetaDeEjemplo> => ({
      id,
      manifiesto: { ...manifiesto, id },
      resultado: { estado: 'leido', valor: { ...resultado, id } },
    });
    expect(defectos(enCarpeta('Ambito/colgante'))).toEqual([
      'la carpeta «Ambito» no tiene un nombre estable: minúsculas, cifras y guiones, como «memoria-virtual»',
    ]);
    expect(defectos(enCarpeta('ambito/Mal'))).toEqual([
      'la carpeta «Mal» no tiene un nombre estable: minúsculas, cifras y guiones, como «memoria-virtual»',
    ]);
  });

  it('un archivo que falta, sobra, se repite o se sale de la carpeta', () => {
    expect(
      defectos({
        manifiesto: {
          ...manifiesto,
          archivos: ['colgante.c', 'falta.h', 'colgante.c', '../fuera.c', '/abs.c'],
        },
        presentes: ['colgante.c', 'a.out', 'manifiesto.json', 'resultados.json'],
        huella: null,
      }),
    ).toEqual([
      'el manifiesto nombra «falta.h», que no está en la carpeta',
      'el manifiesto nombra dos veces «colgante.c»',
      '«../fuera.c» no vale como archivo: tiene que estar dentro de la carpeta del ejemplo',
      '«/abs.c» no vale como archivo: tiene que estar dentro de la carpeta del ejemplo',
      '«a.out» está en la carpeta, pero el manifiesto no lo nombra: añádelo a «archivos» o bórralo',
    ]);
  });

  it('los archivos de la evidencia no son fuentes del ejemplo', () => {
    expect(
      defectos({ manifiesto: { ...manifiesto, archivos: ['colgante.c', 'resultados.json'] }, huella: null }),
    ).toEqual(['«resultados.json» lo escriben las herramientas; no puede ser un archivo del ejemplo']);
  });

  it('cada paso tiene un nombre estable y distinto', () => {
    const otro = { ...manifiesto.pasos[0], id: 'Gcc O2' };
    expect(
      defectos({ manifiesto: { ...manifiesto, pasos: [manifiesto.pasos[0], manifiesto.pasos[0], otro] } }),
    ).toEqual(
      expect.arrayContaining([
        'hay dos pasos que se llaman «gcc»',
        'el paso «Gcc O2» no tiene un nombre estable: minúsculas, cifras y guiones, como «memoria-virtual»',
      ]),
    );
  });

  it('una orden no puede depender de las rutas de esta máquina', () => {
    const conRuta = { ...manifiesto.pasos[0], orden: 'gcc /home/runner/lib.c && ./a.out' };
    expect(
      defectos({ manifiesto: { ...manifiesto, pasos: [conRuta] }, resultado: { estado: 'falta' } }),
    ).toContain(
      'la orden del paso «gcc» usa una ruta de esta máquina («/home/runner/»): dentro del aislamiento solo existe la carpeta del ejemplo',
    );
  });

  it('también una carpeta personal sin nada detrás', () => {
    const conCasa = { ...manifiesto.pasos[0], orden: 'cd /home/runner && make' };
    expect(
      defectos({ manifiesto: { ...manifiesto, pasos: [conCasa] }, resultado: { estado: 'falta' } }),
    ).toContain(
      'la orden del paso «gcc» usa una ruta de esta máquina («/home/runner»): dentro del aislamiento solo existe la carpeta del ejemplo',
    );
  });

  it('el límite de un paso tiene que ser razonable', () => {
    const conLimite = { ...manifiesto.pasos[0], limites: { segundos: 0, memoriaMiB: 100_000 } };
    expect(defectos({ manifiesto: { ...manifiesto, pasos: [conLimite] } })).toEqual(
      expect.arrayContaining([
        'el paso «gcc» tiene un límite de 0 s: tiene que estar entre 1 y 3.600',
        'el paso «gcc» tiene un límite de 100000 MiB: tiene que estar entre 16 y 8.192',
      ]),
    );
  });
});

describe('el resultado guardado', () => {
  it('falta, o no se puede leer', () => {
    expect(defectos({ resultado: { estado: 'falta' } })).toEqual([
      'falta resultados.json: genéralo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
    expect(
      defectos({ resultado: { estado: 'ilegible', motivo: 'pasos.0.senal: se esperaba texto' } }),
    ).toEqual([
      'resultados.json no se puede leer (pasos.0.senal: se esperaba texto): vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
  });

  it('es de una versión anterior y dice qué ha cambiado', () => {
    expect(
      defectos({
        huella: { valor: 'h2', fuentes: { ...fuentes, archivos: [{ nombre: 'colgante.c', huella: 'c2' }] } },
      }),
    ).toEqual([
      'resultados.json es de una versión anterior del ejemplo (ha cambiado colgante.c): vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
  });

  it('sin el detalle de las huellas solo puede decir que algo cambió', () => {
    const { huellas: _, ...sinDetalle } = resultado;
    expect(
      defectos({ resultado: { estado: 'leido', valor: sinDetalle }, huella: { valor: 'h2', fuentes } }),
    ).toEqual([
      'resultados.json es de una versión anterior del ejemplo (ha cambiado el manifiesto o alguno de sus archivos): vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
    expect(defectos({ huella: { valor: 'h2', fuentes } })).toEqual([
      'resultados.json es de una versión anterior del ejemplo (la huella no coincide aunque los archivos son los mismos): vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
  });

  it('es de otro ejemplo o de otros pasos', () => {
    expect(conResultado({ id: 'otro/ejemplo' })).toEqual([
      'resultados.json es de «otro/ejemplo»: vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
    expect(conResultado({ pasos: [] })).toEqual([
      'resultados.json no tiene los mismos pasos que el manifiesto: vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
    expect(conPaso({ orden: 'otra' })).toEqual([
      'resultados.json no tiene los mismos pasos que el manifiesto: vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
  });

  it('ya no cumple lo que el manifiesto espera', () => {
    expect(conPaso({ senal: null, codigoDeSalida: 0, errores: '' })).toEqual([
      'el paso «gcc» espera que lo mate la señal SIGSEGV, pero en resultados.json terminó con el código 0 sin escribir nada',
    ]);
  });

  it('delata la máquina en la que se ejecutó', () => {
    expect(conPaso({ errores: 'en /home/runner/x.c y /Users/usuario/y.c' })).toEqual([
      'el paso «gcc» guarda una ruta de esta máquina («/home/runner/»): vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
      'el paso «gcc» guarda una ruta de esta máquina («/Users/usuario/»): vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
    expect(conPaso({ salida: 'hola, ana, desde portatil-7' })).toEqual([
      'el paso «gcc» guarda el nombre «ana», que es de esta máquina: vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
      'el paso «gcc» guarda el nombre «portatil-7», que es de esta máquina: vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
    expect(conPaso({ errores: 'en 0x7ffc0e100020' })).toEqual([
      'el paso «gcc» guarda la dirección de memoria 0x7ffc0e100020, que cambia en cada ejecución: vuelve a generarlo con «pnpm ejemplos ambito-y-vida/colgante»',
    ]);
  });
});

describe('cómo se cuentan las expectativas y los desenlaces', () => {
  it('cada clase de expectativa', () => {
    expect(describirExpectativa({ clase: 'exito' })).toBe('que termine bien');
    expect(describirExpectativa({ clase: 'exito', salida: { contiene: '42' } })).toBe(
      'que termine bien y escriba «42»',
    );
    expect(describirExpectativa({ clase: 'termina-con', codigo: 3, salida: { patron: '^a+$' } })).toBe(
      'que termine con el código 3 y lo que escriba encaje con /^a+$/',
    );
    expect(describirExpectativa({ clase: 'avisa', diagnostico: 'unused' })).toBe(
      'que termine bien con el aviso «unused»',
    );
    expect(describirExpectativa({ clase: 'no-compila', diagnostico: 'E0502' })).toBe(
      'que no compile y diga «E0502»',
    );
    expect(describirExpectativa({ clase: 'no-enlaza', diagnostico: 'undefined' })).toBe(
      'que no enlace y diga «undefined»',
    );
    expect(describirExpectativa({ clase: 'detectado-por', herramienta: 'thread', aviso: 'data race' })).toBe(
      'que ThreadSanitizer avise con «data race»',
    );
  });

  it('cada desenlace, con lo primero que escribió', () => {
    expect(
      describirDesenlace({ ...paso, senal: null, codigoDeSalida: 1, errores: '\n  error: falta ;\nmás' }),
    ).toBe('terminó con el código 1 y escribió «error: falta ;»');
    expect(describirDesenlace({ ...paso, salida: 'x'.repeat(200), errores: '' })).toBe(
      `lo mató la señal SIGSEGV y escribió «${'x'.repeat(99)}…»`,
    );
  });
});

describe('carpetas de capítulo', () => {
  it('un nombre estable, o uno de servicio que empieza por _', () => {
    expect(esCarpetaDeCapitulo('ambito-y-vida')).toBe(true);
    expect(esCarpetaDeCapitulo('_modelos')).toBe(true);
    expect(esCarpetaDeCapitulo('_')).toBe(false);
    expect(esCarpetaDeCapitulo('Modelos')).toBe(false);
  });
});
