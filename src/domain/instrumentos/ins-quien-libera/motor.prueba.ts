import { describe, expect, it } from 'vitest';
import { insQuienLibera } from './instrumento.ts';
import { huecosDe } from './maquina.ts';
import type { Configuracion, Estado, Puesto } from './maquina.ts';
import { motor } from './motor.ts';

const escena = (id: string) => {
  const encontrada = insQuienLibera.escenarios.find((otra) => otra.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
};

function correr(estado: Estado): Estado {
  const accion = motor.siguiente(estado);
  return accion === null ? estado : correr(motor.reducir(estado, accion).estado);
}
const acabar = (configuracion: Configuracion) => correr(motor.iniciar(configuracion));

/** Todas las maneras de colocar `free` en los huecos de un programa. */
function colocaciones({ lineas }: Configuracion): readonly (readonly Puesto[])[] {
  const lugares = [...huecosDe(lineas)].flatMap(([hueco, variables]) =>
    variables.map((variable) => ({ hueco, variable })),
  );
  return lugares.reduce<readonly (readonly Puesto[])[]>(
    (todas, lugar) => todas.flatMap((puestos) => [puestos, [...puestos, lugar]]),
    [[]],
  );
}

describe('prestar y ceder', () => {
  const { configuracion, prediccion } = escena('prestar-y-ceder');

  it('sin ningún free solo se pierde lo que se prestó', () => {
    const estado = acabar(configuracion);
    expect(estado.fin).toEqual({ como: 'fuga', trozos: ['a'] });
    if (prediccion?.segun !== 'esta-historia') throw new Error('La escena no pregunta nada');
    const final = { estado, terminada: true };
    expect(prediccion.opciones[prediccion.correcta([final])]).toBe('El trozo de `a`');
    expect(prediccion.explicacion([final])).toBe(
      'El de `a` solo se ha prestado, y sigue siendo de `main`. El trozo de `b` lo ha liberado la función que se quedó con él.',
    );
  });

  it.each([
    [{ como: 'limpio' }, 'Nada'],
    [{ como: 'fuga', trozos: ['b'] }, 'El trozo de `b`'],
    [{ como: 'fuga', trozos: ['a', 'b'] }, 'Los dos'],
  ] as const)('si acabara con %j, la respuesta sería «%s»', (fin, opcion) => {
    if (prediccion?.segun !== 'esta-historia') throw new Error('La escena no pregunta nada');
    const estado = { ...acabar(configuracion), fin };
    expect(prediccion.opciones[prediccion.correcta([{ estado, terminada: true }])]).toBe(opcion);
  });

  it('la única manera de hacerlo bien es liberar `a`, y al final', () => {
    const buenas = colocaciones(configuracion).filter(
      (puestos) => acabar({ ...configuracion, puestos }).fin?.como === 'limpio',
    );
    expect(buenas).toEqual([[{ hueco: '3', variable: 'a' }]]);
  });
});

describe('los free justos', () => {
  const { configuracion } = escena('el-minimo');
  const buenas = colocaciones(configuracion).filter((puestos) =>
    [false, true].every((falla) => acabar({ ...configuracion, puestos, falla }).fin?.como === 'limpio'),
  );

  it('hacen falta tres, y no hay ninguna solución con más ni con menos', () => {
    expect(new Set(buenas.map(({ length }) => length))).toEqual(new Set([3]));
  });

  it('en la salida mala van los dos, y en la buena, `a` o su copia', () => {
    const enElBueno = buenas.map((puestos) => puestos.filter(({ hueco }) => hueco !== '1'));
    expect(enElBueno.flat().map(({ variable }) => variable)).toEqual(expect.arrayContaining(['a', 'c']));
    expect(enElBueno.flat().some(({ variable }) => variable === 'b')).toBe(false);
    expect(buenas).toHaveLength(4);
  });

  it('sin ningún free, por el camino bueno se pierde uno y por el malo, los dos', () => {
    expect(acabar(configuracion).fin).toEqual({ como: 'fuga', trozos: ['a'] });
    expect(acabar({ ...configuracion, falla: true }).fin).toEqual({ como: 'fuga', trozos: ['a', 'b'] });
  });
});

describe('las escenas caben enteras en su horizonte', () => {
  it.each(insQuienLibera.escenarios.map((una) => [una.id, una] as const))(
    '%s, con todos los free que caben',
    (_, { configuracion, horizonte }) => {
      let masLarga = 0;
      for (const puestos of colocaciones(configuracion)) {
        let estado = motor.iniciar({ ...configuracion, puestos });
        let pasos = 0;
        for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
          estado = motor.reducir(estado, accion).estado;
          pasos += 1;
        }
        masLarga = Math.max(masLarga, pasos);
      }
      expect(masLarga).toBeLessThanOrEqual(horizonte);
    },
  );
});

describe('los invariantes', () => {
  const [deLasVariables, deLoPerdido] = motor.invariantes;
  const bueno = acabar(escena('prestar-y-ceder').configuracion);

  it('se cumplen en un final de verdad', () => {
    expect(motor.invariantes.map(({ seCumple }) => seCumple(bueno))).toEqual([true, true]);
  });

  it('notan una variable que señala un trozo que nadie pidió', () => {
    expect(deLasVariables?.seCumple({ ...bueno, variables: [{ nombre: 'z', trozo: 'z' }] })).toBe(false);
  });

  it.each([
    [{ como: 'limpio' }, false],
    [{ como: 'fuga', trozos: ['b'] }, false],
    [{ como: 'fuga', trozos: ['a'] }, true],
    [{ como: 'doble-liberacion', variable: 'a', trozo: 'a', donde: 1 }, true],
    [null, true],
  ] as const)('con `a` sin liberar, acabar con %j da %s', (fin, cumple) => {
    expect(deLoPerdido?.seCumple({ ...bueno, fin })).toBe(cumple);
  });

  it('y admite el final limpio si todo está liberado', () => {
    const trozos = bueno.trozos.map((trozo) => ({ ...trozo, liberado: true }));
    expect(deLoPerdido?.seCumple({ ...bueno, trozos, fin: { como: 'limpio' } })).toBe(true);
  });
});
