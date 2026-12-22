/** Los textos de la mesa, de corrido y tal como los oye el lector. Se guardan en `relatos/`. */
import { describe, expect, it } from 'vitest';
import { mesaDeDeclaraciones } from '#dominio/laboratorios/lab05/declaraciones/mesa.ts';
import type { Accion, Configuracion } from '#dominio/laboratorios/lab05/declaraciones/modelo.ts';
import { contarEscena, contarPaso, contarPiezas } from '../relato.ts';

const { motor, escenarios } = mesaDeDeclaraciones;

describe('las escenas', () => {
  it.each(escenarios.map((escena) => [escena.id, escena] as const))('%s', async (id, escena) => {
    await expect(contarEscena(mesaDeDeclaraciones, escena)).toMatchFileSnapshot(`relatos/${id}.txt`);
  });
});

/** Aplica un guion entero y cuenta lo que responde la mesa a cada cosa. */
function seguir(configuracion: Configuracion, guion: readonly Accion[]): string {
  let estado = motor.iniciar(configuracion);
  const pasos = guion.map((accion) => {
    const contado = contarPaso(motor, estado, accion);
    ({ estado } = contado);
    return contado.texto;
  });
  return `${JSON.stringify(configuracion)}\n${[...pasos, contarPiezas(motor, estado)].join('\n')}\n`;
}

const elegir = (pieza: string): Accion => ({ tipo: 'elegir', pieza });
const SEGUIR: Accion = { tipo: 'seguir' };
const TERMINAR: Accion = { tipo: 'terminar' };
const PUNTERO: Accion = { tipo: 'anadir', capa: { clase: 'puntero', cv: [] } };
const ARRAY: Accion = { tipo: 'anadir', capa: { clase: 'array', limite: 2 } };
const REFERENCIA: Accion = { tipo: 'anadir', capa: { clase: 'referencia', valor: 'lvalue' } };
const FUNCION: Accion = { tipo: 'anadir', capa: { clase: 'funcion', parametros: ['int', 'char'] } };
const ENTERO: Accion = { tipo: 'poner-base', base: 'int' };

describe('lo que hace el lector, y lo que no procede', () => {
  const nodo = (texto: string, forma: string): string => {
    const estado = motor.iniciar({ actividad: 'analizar', lenguaje: 'cpp', texto });
    const { estado: leido } = motor.reducir(estado, TERMINAR);
    const partes = (id: string): readonly string[] => {
      const pieza = motor.examinar(leido, id);
      return pieza === null
        ? []
        : [...(pieza.nombre.startsWith(forma) ? [id] : []), ...pieza.partes.flatMap(partes)];
    };
    return partes('arbol')[0] ?? 'ninguno';
  };

  it('al analizar', async () => {
    const guiones = [
      seguir({ actividad: 'analizar', lenguaje: 'cpp', texto: 'int *f(' }, [
        SEGUIR,
        PUNTERO,
        TERMINAR,
        TERMINAR,
        SEGUIR,
      ]),
      seguir({ actividad: 'analizar', lenguaje: 'cpp', texto: 'int &a[3];' }, [TERMINAR]),
      seguir({ actividad: 'analizar', lenguaje: 'c', texto: '' }, [SEGUIR, TERMINAR]),
      seguir(
        {
          actividad: 'analizar',
          lenguaje: 'cpp',
          texto: 'static thread_local volatile unsigned long x, *const y = 0;',
        },
        [TERMINAR],
      ),
      seguir(
        {
          actividad: 'analizar',
          lenguaje: 'cpp',
          texto: 'template <class T, int N> auto f(T (&a)[N], int...) noexcept -> decltype(N);',
        },
        [TERMINAR],
      ),
    ];
    await expect(guiones.join('\n')).toMatchFileSnapshot('relatos/lector-analizar.txt');
  });

  it('al leer', async () => {
    const texto = 'int *(*(*f)(int))[2][3];';
    const configuracion = { actividad: 'leer', lenguaje: 'cpp', texto, recetas: true } as const;
    const puntero = nodo(texto, 'Puntero');
    const array = nodo(texto, 'Array');
    const guiones = [
      seguir(configuracion, [
        elegir('base'),
        elegir('nombre'),
        elegir('nodo-99'),
        elegir(puntero),
        elegir(array),
        SEGUIR,
        SEGUIR,
        SEGUIR,
        elegir(array),
        SEGUIR,
        PUNTERO,
        ENTERO,
        TERMINAR,
        SEGUIR,
      ]),
      seguir({ ...configuracion, recetas: false, texto: 'int (x)' }, [TERMINAR, SEGUIR]),
      seguir({ ...configuracion, texto: '3;' }, [SEGUIR, TERMINAR, elegir('base')]),
    ];
    await expect(guiones.join('\n')).toMatchFileSnapshot('relatos/lector-leer.txt');
  });

  it('al escribir', async () => {
    const guiones = [
      seguir({ actividad: 'escribir', nombre: 'x', pedido: null }, [
        SEGUIR,
        TERMINAR,
        elegir('base'),
        ARRAY,
        REFERENCIA,
        FUNCION,
        PUNTERO,
        FUNCION,
        ARRAY,
        PUNTERO,
        ARRAY,
        { tipo: 'poner-base', base: 'nada' },
        ENTERO,
        ENTERO,
        PUNTERO,
        SEGUIR,
      ]),
      seguir({ actividad: 'escribir', nombre: 'v', pedido: null }, [
        { tipo: 'poner-base', base: 'void' },
        REFERENCIA,
        REFERENCIA,
        PUNTERO,
        { tipo: 'poner-base', base: 'void' },
      ]),
      seguir(
        { actividad: 'escribir', nombre: 'n', pedido: null },
        Array.from({ length: 9 }, () => PUNTERO),
      ),
      seguir(
        {
          actividad: 'escribir',
          nombre: 'm',
          pedido: {
            capas: [
              { clase: 'miembro', de: 'S' },
              { clase: 'puntero', cv: ['const'] },
              { clase: 'funcion', parametros: [] },
              { clase: 'referencia', valor: 'rvalue' },
            ],
            base: 'const char',
          },
        },
        [PUNTERO, SEGUIR, TERMINAR],
      ),
      seguir(
        {
          actividad: 'escribir',
          nombre: 'm',
          pedido: {
            capas: [
              { clase: 'miembro', de: 'S' },
              { clase: 'funcion', parametros: ['int'] },
            ],
            base: 'char',
          },
        },
        [TERMINAR, TERMINAR],
      ),
    ];
    await expect(guiones.join('\n')).toMatchFileSnapshot('relatos/lector-escribir.txt');
  });

  it('al quitar', async () => {
    const texto =
      'struct S { int n; };\n[[nodiscard]] extern const int *const (*f(int *const p, volatile S, int a[4], void (*q)(int) = 0) noexcept(true))[2];';
    const guiones = [
      seguir({ actividad: 'quitar', lenguaje: 'cpp', texto }, [
        SEGUIR,
        elegir('pieza-1'),
        elegir('pieza-99'),
        ARRAY,
        TERMINAR,
        SEGUIR,
      ]),
      seguir({ actividad: 'quitar', lenguaje: 'cpp', texto: '3;' }, [SEGUIR]),
    ];
    await expect(guiones.join('\n')).toMatchFileSnapshot('relatos/lector-quitar.txt');
  });

  it('al asignar', async () => {
    const guiones = [
      seguir(
        {
          actividad: 'asignar',
          lenguaje: 'cpp',
          texto: 'struct S { int n; };\nextern volatile S *const (&a)[2];',
        },
        [elegir('objeto-2'), elegir('objeto-2'), elegir('objeto-7'), ENTERO, SEGUIR, SEGUIR, SEGUIR],
      ),
      seguir({ actividad: 'asignar', lenguaje: 'cpp', texto: 'struct Q;\nextern Q *const p;' }, [TERMINAR]),
      seguir(
        { actividad: 'asignar', lenguaje: 'c', texto: 'struct S { int n; };\nextern volatile struct S **p;' },
        [TERMINAR],
      ),
      seguir({ actividad: 'asignar', lenguaje: 'cpp', texto: 'void f();' }, [SEGUIR]),
    ];
    await expect(guiones.join('\n')).toMatchFileSnapshot('relatos/lector-asignar.txt');
  });
});
