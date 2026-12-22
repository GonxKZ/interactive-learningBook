/** Los textos de la mesa, de corrido y tal como los oye el lector. Se guardan en `relatos/`. */
import { describe, expect, it } from 'vitest';
import { mesaDeCategorias } from '#dominio/laboratorios/lab05/categorias/mesa.ts';
import type { Configuracion } from '#dominio/laboratorios/lab05/categorias/modelo.ts';
import { contarEscena, contarPaso, contarPiezas } from '../relato.ts';

const { motor, escenarios } = mesaDeCategorias;

describe('las escenas', () => {
  it.each(escenarios.map((escena) => [escena.id, escena] as const))('%s', async (id, escena) => {
    await expect(contarEscena(mesaDeCategorias, escena)).toMatchFileSnapshot(`relatos/${id}.txt`);
  });
});

/** Todos los pasos contados uno a uno, y las piezas al final. */
function deCorrido(configuracion: Configuracion): string {
  let estado = motor.iniciar(configuracion);
  const pasos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const contado = contarPaso(motor, estado, accion);
    ({ estado } = contado);
    pasos.push(contado.texto);
  }
  pasos.push(contarPaso(motor, estado, { tipo: 'seguir' }).texto);
  return `${JSON.stringify(configuracion)}\n${[...pasos, contarPiezas(motor, estado)].join('\n')}\n`;
}

const CABECERA =
  'struct S { int n; int& izq() &; int&& der() &&; };\nstruct Q;\nenum class K { k1 };\nvoid nada();\nint f(int);\nint g(int&);\nint g(int&&);\nS crear();\nextern S s;\nextern const S cs;\nextern int i;\nextern int a[3];\nextern Q* pq;';

describe('lo que escribe el lector', () => {
  it('expresiones de todas clases, compilen o no', async () => {
    const expresiones = [
      'i++',
      '++i',
      'a',
      'a[1]',
      'i ? s : crear()',
      'cs.n = 3',
      'crear().izq()',
      'crear().der()',
      'nada()',
      'f',
      'g(i + 1)',
      'g(K::k1)',
      '*pq',
      'static_cast<const S&&>(s)',
      'sizeof(S)',
      'noHay',
      '',
      '3 +',
    ];
    const relatos = expresiones.map((expresion) =>
      deCorrido({ actividad: 'clasificar', cabecera: CABECERA, expresion }),
    );
    await expect(relatos.join('\n')).toMatchFileSnapshot('relatos/lector-clasificar.txt');
  });

  it('programas de todas clases, compilen o no', async () => {
    const programas = [
      'T a = vuelta(crear());',
      'T a(1);\nT b = a;\na = crear();\na = b;\na = 9;\na.n = 4;',
      'T&& r = std::move(crear());\nint n = r.n;',
      'const int& r = crear().n;\nint n = r + 1;',
      'int n = guardar(crear());\nint m = gastar(crear());\n++n;\nn += m;',
      'const T a(1);\na = crear();',
      'T a = mirar(crear()) + mirar(crear());',
      'T a;',
      'T a(1);\nT a(2);',
      'T& r = crear();',
      'if (true) {}',
      '',
    ];
    const relatos = programas.flatMap((lineas) =>
      (['cpp23', 'cpp14-sin-elidir'] as const).map((modo) =>
        deCorrido({ actividad: 'ejecutar', lineas, modo }),
      ),
    );
    await expect(relatos.join('\n')).toMatchFileSnapshot('relatos/lector-ejecutar.txt');
  });
});
