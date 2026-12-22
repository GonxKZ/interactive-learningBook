import { describe, expect, it } from 'vitest';
import type { ManifiestoDeEjemplo } from './evidencia.ts';
import { juzgarEjemplo, programasDeUnaOrden } from './juicio.ts';
import type { Ejecutado, PasoEjecutado } from './juicio.ts';

const manifiesto: ManifiestoDeEjemplo = {
  id: 'ambito-y-vida/colgante',
  titulo: 'Un puntero a una variable que ya no existe',
  archivos: ['colgante.c'],
  pasos: [
    {
      id: 'gcc',
      titulo: 'GCC',
      orden: 'gcc colgante.c -o c && ./c',
      espera: { clase: 'exito', salida: { contiene: 'hola' } },
    },
  ],
  determinista: true,
};

const bien: PasoEjecutado = { codigo: 0, senal: null, salida: 'hola\n', errores: '', cortado: null };

const ejecutado = (rondas: Ejecutado['rondas'], cambio: Partial<Ejecutado> = {}): Ejecutado => ({
  manifiesto,
  rondas,
  maquina: {
    carpeta: '/tmp/ejemplo',
    casas: ['/home/runner', '/home/usuario'],
    usuario: 'runner',
    nombre: 'portatil-7',
  },
  huella: { valor: 'h1', fuentes: { manifiesto: 'm1', archivos: [{ nombre: 'colgante.c', huella: 'c1' }] } },
  herramientas: { gcc: 'gcc 15.2.0' },
  ejecutado: '2026-12-16T03:00:00.000Z',
  ...cambio,
});

const errores = (rondas: Ejecutado['rondas'], cambio: Partial<Ejecutado> = {}): readonly string[] => {
  const veredicto = juzgarEjemplo(ejecutado(rondas, cambio));
  return veredicto.bien ? [] : veredicto.errores;
};

describe('juzgar dos ejecuciones de un ejemplo', () => {
  it('apunta cómo estaba la máquina solo si el resultado puede depender de ello', () => {
    const estado = {
      perfil: 'low-power',
      megahercios: 1397,
      megaherciosPermitidos: 4001,
      turbo: true,
      carga: 0.5,
    };
    const guardado = (cambio: Partial<Ejecutado>): unknown => {
      const veredicto = juzgarEjemplo(ejecutado([[bien], [bien]], cambio));
      return veredicto.bien && 'estado' in veredicto.resultado ? veredicto.resultado.estado : 'nada';
    };
    const azaroso = { ...manifiesto, determinista: false };
    expect(guardado({ estado, manifiesto: azaroso })).toEqual(estado);
    expect(guardado({ manifiesto: azaroso })).toBe('nada');
    expect(guardado({ estado })).toBe('nada');
  });

  it('si todo va bien, guarda la primera, limpia y con la huella', () => {
    const veredicto = juzgarEjemplo(
      ejecutado([[{ ...bien, errores: '/tmp/ejemplo/colgante.c:3: aviso' }], [bien]]),
    );
    expect(veredicto).toEqual({
      bien: false,
      errores: [
        'el manifiesto dice que el ejemplo es determinista, pero el paso «gcc» cambia de una ejecución a otra: la línea 1 de los errores dice «colgante.c:3: aviso» la primera vez y está vacía la segunda',
      ],
    });
    const iguales = { ...bien, errores: '/tmp/ejemplo/colgante.c:3: aviso\n' };
    expect(juzgarEjemplo(ejecutado([[iguales], [iguales]]))).toEqual({
      bien: true,
      resultado: {
        id: 'ambito-y-vida/colgante',
        huella: 'h1',
        huellas: { manifiesto: 'm1', archivos: [{ nombre: 'colgante.c', huella: 'c1' }] },
        ejecutado: '2026-12-16T03:00:00.000Z',
        herramientas: { gcc: 'gcc 15.2.0' },
        pasos: [
          {
            id: 'gcc',
            orden: 'gcc colgante.c -o c && ./c',
            codigoDeSalida: 0,
            senal: null,
            salida: 'hola\n',
            errores: 'colgante.c:3: aviso\n',
          },
        ],
      },
    });
  });

  it('las direcciones que cambian no rompen el determinismo', () => {
    const veredicto = juzgarEjemplo(
      ejecutado([
        [{ ...bien, salida: 'hola en 0x7ffc00001000\n' }],
        [{ ...bien, salida: 'hola en 0x7ffd00002000\n' }],
      ]),
    );
    expect(veredicto.bien && veredicto.resultado.pasos[0]?.salida).toBe('hola en ‹A›\n');
  });

  it('un ejemplo que no es determinista guarda la primera ejecución aunque la segunda cambie', () => {
    const veredicto = juzgarEjemplo(
      ejecutado([[{ ...bien, salida: 'hola 1\n' }], [{ ...bien, salida: 'hola 2\n' }]], {
        manifiesto: { ...manifiesto, determinista: false },
      }),
    );
    expect(veredicto.bien && veredicto.resultado.pasos[0]?.salida).toBe('hola 1\n');
  });

  it('dice qué paso no hace lo que espera el manifiesto', () => {
    const muere: PasoEjecutado = { ...bien, codigo: null, senal: 'SIGSEGV', salida: '' };
    expect(errores([[muere], [muere]])).toEqual([
      'el paso «gcc» no hace lo que dice el manifiesto: espera que termine bien y escriba «hola», pero lo mató la señal SIGSEGV sin escribir nada',
    ]);
  });

  it('lo que se cumple solo a veces no vale', () => {
    const muere: PasoEjecutado = { ...bien, codigo: null, senal: 'SIGSEGV', salida: '' };
    expect(errores([[bien], [muere]], { manifiesto: { ...manifiesto, determinista: false } })).toEqual([
      'el paso «gcc» hace lo que dice el manifiesto solo a veces: la segunda vez lo mató la señal SIGSEGV sin escribir nada',
    ]);
    expect(errores([[muere], [bien]], { manifiesto: { ...manifiesto, determinista: false } })).toEqual([
      'el paso «gcc» hace lo que dice el manifiesto solo a veces: la primera vez lo mató la señal SIGSEGV sin escribir nada',
    ]);
  });

  it('un paso cortado por un límite no se guarda', () => {
    expect(errores([[{ ...bien, cortado: 'tiempo' }], [bien]])).toEqual([
      'el paso «gcc» se cortó porque tardó más de 120 s; si de verdad necesita más, súbelo con «limites.segundos»',
    ]);
    const conLimites = {
      ...manifiesto,
      pasos: [{ ...manifiesto.pasos[0], limites: { segundos: 5, memoriaMiB: 64 } }],
    } as const;
    expect(errores([[bien], [{ ...bien, cortado: 'memoria' }]], { manifiesto: conLimites })).toEqual([
      'el paso «gcc» se cortó porque se quedó sin memoria (64 MiB); si de verdad necesita más, súbela con «limites.memoriaMiB»',
    ]);
    expect(errores([[{ ...bien, cortado: 'salida' }], [bien]])).toEqual([
      'el paso «gcc» se cortó porque escribió más de 1 MiB',
    ]);
  });

  it('el número de pasos tiene que cuadrar con el manifiesto', () => {
    expect(errores([[], [bien]])).toEqual([
      'el manifiesto tiene 1 paso, pero las ejecuciones han dado 0 y 1',
    ]);
  });

  it('si algo delataría la máquina después de limpiar, no se guarda', () => {
    const conRuta = { ...bien, salida: 'hola desde /Users/usuario/\n' };
    expect(errores([[conRuta], [conRuta]])).toEqual([
      'el paso «gcc» guardaría una ruta de esta máquina («/Users/usuario/»)',
    ]);
  });

  it('dice dónde cambia la salida, aunque una ejecución escriba más líneas', () => {
    expect(errores([[{ ...bien, salida: 'hola\nuno\n' }], [{ ...bien, salida: 'hola\n' }]])).toEqual([
      'el manifiesto dice que el ejemplo es determinista, pero el paso «gcc» cambia de una ejecución a otra: la línea 2 de la salida dice «uno» la primera vez y está vacía la segunda',
    ]);
    const conCodigo = (codigo: number): PasoEjecutado => ({ ...bien, codigo });
    expect(
      errores([[conCodigo(0)], [conCodigo(1)]], {
        manifiesto: {
          ...manifiesto,
          pasos: [{ ...manifiesto.pasos[0], espera: { clase: 'avisa', diagnostico: 'hola' } }],
        },
      }),
    ).toContain(
      'el manifiesto dice que el ejemplo es determinista, pero el paso «gcc» cambia de una ejecución a otra: terminó con el código 0 la primera vez y con el código 1 la segunda',
    );
  });
});

describe('qué programas usa una orden', () => {
  it('el primero de cada orden encadenada, sin rutas ni asignaciones', () => {
    expect(programasDeUnaOrden('gcc -std=c23 -Wall -O0 colgante.c -o c && ./c')).toEqual(['gcc']);
    expect(programasDeUnaOrden('javac Main.java && java Main')).toEqual(['javac', 'java']);
    expect(programasDeUnaOrden('CC=clang make && time ./a | tee x; exec env X=1 valgrind ./a')).toEqual([
      'make',
      'tee',
      'valgrind',
    ]);
    expect(programasDeUnaOrden('echo "a && b" || rustc -O r.rs\nnvcc k.cu')).toEqual([
      'echo',
      'rustc',
      'nvcc',
    ]);
    expect(programasDeUnaOrden('gcc a.c && gcc b.c')).toEqual(['gcc']);
  });
});
