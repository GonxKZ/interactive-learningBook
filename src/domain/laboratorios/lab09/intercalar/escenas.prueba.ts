import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { desenlace } from './ejecucion.ts';
import { escenas } from './escenas.ts';
import { motor } from './motor.ts';
import { CATALOGO } from './programas.ts';
import { explorar } from './exploracion.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

type Paso = readonly [accion: Accion, estado: Estado];

function piloto(
  configuracion: Configuracion,
  preparacion: readonly Accion[],
  horizonte: number,
): readonly Paso[] {
  let estado = preparacion.reduce(
    (actual, accion) => motor.reducir(actual, accion).estado,
    motor.iniciar(configuracion),
  );
  const pasos: Paso[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    if (pasos.length === horizonte) break;
    estado = motor.reducir(estado, accion).estado;
    pasos.push([accion, estado]);
  }
  return pasos;
}

/** Cómo acaban las historias de una escena, primero la suya y luego la que se compara con ella. */
function finales(id: string): readonly string[] {
  const escena = escenas.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  const { configuracion, comparar, preparacion = [], horizonte } = escena;
  return [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])].map((una) => {
    const ultimo = piloto(una, preparacion, horizonte).at(-1)?.[1];
    return ultimo === undefined ? '' : desenlace(ultimo.programa, ultimo.ejecucion);
  });
}

describe('lo que enseña cada escena si nadie toca nada', () => {
  const CARRERA = 'carrera de datos';
  it.each<[string, readonly string[]]>([
    ['sumar-sin-atomicos', [CARRERA, 'n = 2']],
    ['contador-con-carrera', ['n = 2', 'n = 6']],
    ['la-bandera', ['r1 = 1, r2 = 42', CARRERA]],
    ['paso-de-mensaje', ['r1 = 1, r2 = 0', 'r1 = 1, r2 = 1']],
    ['una-valla-en-medio', ['r1 = 0, r2 = 0', 'r1 = 0, r2 = 1']],
    ['dekker-con-acquire', [CARRERA, 'r1 = 0, r2 = 1']],
    ['sb-seq-cst', ['r1 = 0, r2 = 1', 'r1 = 0, r2 = 0']],
    ['la-cadena-de-tres', ['r1 = 1, r2 = 1, r3 = 42', CARRERA]],
    ['secuencia-de-liberacion', ['r1 = 2, r2 = 42', CARRERA]],
    ['cada-cual-ve-un-orden', ['r1 = 1, r2 = 0, r3 = 1, r4 = 0', 'r1 = 1, r2 = 0, r3 = 1, r4 = 1']],
    ['iriw', ['r1 = 1, r2 = 0, r3 = 1, r4 = 0', 'r1 = 1, r2 = 0, r3 = 1, r4 = 1']],
    ['mp-en-arm', ['r1 = 1, r2 = 1', 'r1 = 1, r2 = 0']],
    ['cerrojo-giratorio', ['n = 2', CARRERA]],
    ['un-fallo-de-la-norma', ['r1 = 1, r2 = 0, r3 = 1, r4 = 1', 'r1 = 1, r2 = 0, r3 = 1, r4 = 0']],
    ['busca-el-final-imposible', ['r1 = 2, r2 = 2']],
    ['libre', ['r1 = 1, r2 = 1']],
  ])('%s', (id, esperados) => {
    expect(finales(id)).toEqual(esperados);
  });

  it('están todas', () => {
    expect(escenas.at(-1)?.id).toBe('libre');
    expect(escenas).toHaveLength(16);
  });
});

describe('las comparaciones', () => {
  // Con la misma historia hasta el paso que las separa, el lector ve de golpe qué cambia el orden elegido.
  const cuantasLineas = ({ programa }: Configuracion): number => programa.hilos.flat().length;
  const parejas = escenas.flatMap(({ id, configuracion, comparar, preparacion = [], horizonte }) => {
    if (comparar === undefined) return [];
    // Con el `mutex` o con `fetch_add` hay otras líneas, y las historias no se pueden comparar paso a paso.
    if (cuantasLineas(configuracion) !== cuantasLineas(comparar.configuracion)) return [];
    const una = piloto(configuracion, preparacion, horizonte);
    return [{ id, una, otra: piloto(comparar.configuracion, preparacion, horizonte) }];
  });

  it.each(parejas)('las dos historias de $id van iguales y solo se separan al final', ({ una, otra }) => {
    const distinta = una.findIndex(
      ([accion], paso) => JSON.stringify(accion) !== JSON.stringify(otra[paso]?.[0]),
    );
    expect(distinta === -1 ? una.length : distinta + 1).toBeGreaterThanOrEqual(
      Math.min(una.length, otra.length) - 1,
    );
  });
});

describe('las preguntas', () => {
  const respuestas = Object.fromEntries(
    escenas.map((escena) => [
      escena.id,
      escena.prediccion === undefined ? null : responderEscena(motor, escena),
    ]),
  );
  const respondida = (id: string): { readonly opcion: string; readonly explicacion: string } => {
    const respuesta = respuestas[id];
    const escena = escenas.find((una) => una.id === id);
    if (respuesta?.clase !== 'respondida') throw new Error(`«${id}» no tiene respuesta`);
    return {
      opcion: escena?.prediccion?.opciones[respuesta.opcion] ?? '',
      explicacion: respuesta.explicacion,
    };
  };

  it.each<[string, string, string]>([
    [
      'sumar-sin-atomicos',
      'Nada: C++ no le da ningún significado',
      'Acaban en una carrera de datos 4 de las 4 historias',
    ],
    ['contador-con-carrera', '2', 'Puede acabar en 2, 3, 4, 5 o 6.'],
    [
      'la-bandera',
      'Hay una carrera de datos',
      'acaba en `r1 = 1, r2 = 42`, y con `relaxed`, en una carrera de datos.',
    ],
    ['paso-de-mensaje', 'Sí, puede', '`r1 = 1, r2 = 0` y `r1 = 1, r2 = 1`'],
    ['una-valla-en-medio', 'Sí, pueden', '`r1 = 0, r2 = 0`, `r1 = 0, r2 = 1`'],
    [
      'dekker-con-acquire',
      'Sí, pueden entrar los dos',
      'De las 5 maneras de acabar, 2 son con los dos dentro',
    ],
    ['sb-seq-cst', '`r1 = 0, r2 = 0`', 'Salen `r1 = 0, r2 = 1`, `r1 = 1, r2 = 0` y `r1 = 1, r2 = 1`.'],
    [
      'la-cadena-de-tres',
      'Sí, le llega a través del hilo 2',
      'No hay ninguna carrera entre los finales posibles',
    ],
    [
      'secuencia-de-liberacion',
      'Sí, sigue sincronizado con el hilo 1',
      'Los finales son `r1 = 0`, `r1 = 1` y `r1 = 2, r2 = 42`.',
    ],
    [
      'cada-cual-ve-un-orden',
      'Sí, cada uno puede ver un orden',
      'Entre los 16 finales posibles está `r1 = 1, r2 = 0, r3 = 1, r4 = 0`.',
    ],
    ['iriw', 'Solo en C++', 'C++ llega a `r1 = 1, r2 = 0, r3 = 1, r4 = 0` y ARMv8 se queda en'],
    ['mp-en-arm', 'Solo en ARMv8', 'x86-64 acaba en `r1 = 1, r2 = 1` y ARMv8 en `r1 = 1, r2 = 0`.'],
    [
      'cerrojo-giratorio',
      'Entra uno solo, pero hay una carrera de datos',
      'acaba en `n = 2`, y con `relaxed`, en una carrera de datos.',
    ],
    ['un-fallo-de-la-norma', 'Solo en x86-64', 'La norma se queda en `r1 = 1, r2 = 0, r3 = 1, r4 = 1`'],
    ['busca-el-final-imposible', 'No, ni siquiera con `relaxed`', '`r1 = 1, r2 = 2` y `r1 = 2, r2 = 2`.'],
  ])('%s', (id, opcion, frase) => {
    expect(respondida(id).opcion).toBe(opcion);
    expect(respondida(id).explicacion).toContain(frase);
  });

  it('cambian de respuesta si cambia lo que ocurre', () => {
    /** Contesta la pregunta de una escena con el programa, o la regla, de la historia con la que se compara. */
    const alReves = (id: string): string => {
      const escena = escenas.find((una) => una.id === id);
      if (escena?.prediccion === undefined || escena.comparar === undefined) throw new Error(`falta «${id}»`);
      const { configuracion, comparar } = escena;
      const respuesta = responderEscena(motor, {
        ...escena,
        configuracion: comparar.configuracion,
        comparar: { ...comparar, configuracion },
      });
      return respuesta?.clase === 'respondida' ? (escena.prediccion.opciones[respuesta.opcion] ?? '') : '';
    };
    expect(
      Object.fromEntries(
        escenas.flatMap(({ id, comparar }) => (comparar === undefined ? [] : [[id, alReves(id)]])),
      ),
    ).toEqual({
      'sumar-sin-atomicos': 'Siempre 2',
      'contador-con-carrera': '6',
      'la-bandera': 'Lee el 42, que se guardó antes',
      'paso-de-mensaje': 'No, el dato se escribió antes',
      'una-valla-en-medio': 'No, la valla las separa',
      'dekker-con-acquire': 'No, uno de los dos verá la bandera del otro',
      'sb-seq-cst': 'Pueden salir todos',
      'la-cadena-de-tres': 'No, nunca se sincroniza con el hilo 1',
      'secuencia-de-liberacion': 'No, ese 2 lo ha escrito una operación `relaxed`',
      'cada-cual-ve-un-orden': 'No, una de las dos se escribió antes',
      iriw: 'Solo en ARMv8',
      'mp-en-arm': 'Solo en x86-64',
      'cerrojo-giratorio': 'Nada, sigue entrando uno solo',
      'un-fallo-de-la-norma': 'Solo según la norma',
    });
  });
});

describe('el catálogo de la escena libre', () => {
  it('no repite identificadores y se puede mirar entero con todas las reglas', () => {
    expect(new Set(CATALOGO.map(({ id }) => id)).size).toBe(CATALOGO.length);
    for (const { programa, id } of CATALOGO) {
      expect(explorar(programa, 'cpp')?.finales.length, id).toBeGreaterThan(0);
    }
  });
});
