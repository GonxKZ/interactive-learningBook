import { describe, expect, it } from 'vitest';
import { mesaDeFallos } from '#dominio/instrumentos/ins-contador-de-fallos/instrumento.ts';
import type { Accion, Estado, Suceso } from '#dominio/instrumentos/ins-contador-de-fallos/motor.ts';
import { escenaComparada, partidaDe } from '#dominio/laboratorios/nucleo/historias.ts';
import {
  altoDe,
  alturaDeMarco,
  alturaDePagina,
  deQuienEs,
  idDeMarco,
  idDePagina,
  loDeAhora,
  marcosOcupados,
  palotes,
  viajesDe,
} from './dibujo.ts';

const { motor, escenarios } = mesaDeFallos;
type Escena = (typeof escenarios)[number];

interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

/** Los pasos de una historia, desde donde la coge el lector. */
function pasosDe(escena: Escena): readonly Paso[] {
  let estado = partidaDe(motor, escena);
  const pasos: Paso[] = [{ estado, sucesos: [] }];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    pasos.push(paso);
    ({ estado } = paso);
  }
  return pasos;
}

const TODOS = escenarios.flatMap((una) => {
  const otra = escenaComparada(una);
  return [...pasosDe(una), ...(otra === null ? [] : pasosDe(otra))];
});

/** Lo que pasa al hacer unas cuantas cosas seguidas. Cuenta solo la última. */
function alFinalDe(...acciones: readonly Accion[]): Paso {
  const [primera] = escenarios;
  if (primera === undefined) throw new Error('no hay ninguna escena');
  return acciones.reduce<Paso>(({ estado }, accion) => motor.reducir(estado, accion), {
    estado: motor.iniciar(primera.configuracion),
    sucesos: [],
  });
}

const escribe = (proceso: 'padre' | 'hijo'): Accion => ({ tipo: 'escribir', proceso, pagina: 0 });
const lee: Accion = { tipo: 'leer', proceso: 'padre', pagina: 0 };
const fork: Accion = { tipo: 'fork' };

describe('los palotes', () => {
  it.for([
    [0, []],
    [4, [4]],
    [5, [5]],
    [8, [5, 3]],
    [10, [5, 5]],
  ] as const)('%i se cuentan de cinco en cinco', ([cuantos, grupos]) => {
    expect(palotes(cuantos)).toEqual(grupos);
  });
});

describe('a qué altura va cada cosa', () => {
  it('cada página queda enfrente del marco en el que se pone la primera vez', () => {
    for (const pagina of [0, 1, 2, 3]) {
      expect(alturaDePagina(pagina)).toBe(alturaDeMarco(pagina + 1, 9));
    }
  });

  it('el marco de los ceros va el último, despegado de los demás', () => {
    const alturas = Array.from({ length: 9 }, (_, marco) => alturaDeMarco(marco, 9));
    expect(alturas).toEqual([9, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5]);
    expect(altoDe(9)).toBe(9.5);
  });
});

describe('lo que ha pasado en este paso', () => {
  it('leer una página sin estrenar es un fallo, y no copia nada', () => {
    const { sucesos } = alFinalDe(lee);
    expect(loDeAhora(sucesos)).toEqual({ pagina: 'padre/pagina-0', conFallo: true, copia: null });
    expect(viajesDe({ sucesos })).toEqual([
      { desde: 'ram/marco-0', hacia: 'padre/pagina-0', que: '0', tramo: [0.1, 0.95] },
    ]);
  });

  it('la segunda vez ya no hay fallo', () => {
    const { sucesos } = alFinalDe(lee, lee);
    expect(loDeAhora(sucesos)).toEqual({ pagina: 'padre/pagina-0', conFallo: false, copia: null });
  });

  it('en la primera escritura después de `fork` se copia el marco entero, y luego se escribe en él', () => {
    const { sucesos } = alFinalDe(escribe('padre'), fork, escribe('hijo'));
    expect(loDeAhora(sucesos).copia).toEqual({ quien: 'hijo', de: 1, a: 2 });
    expect(viajesDe({ sucesos })).toEqual([
      { desde: 'ram/marco-1', hacia: 'ram/marco-2', que: '4096 bytes', tramo: [0, 0.55] },
      { desde: 'hijo/pagina-0', hacia: 'ram/marco-2', que: '2', tramo: [0.55, 0.95] },
    ]);
  });

  it('`fork` lleva la tabla del padre al hijo', () => {
    const { sucesos } = alFinalDe(escribe('padre'), fork);
    expect(viajesDe({ sucesos })).toEqual([{ desde: 'padre', hacia: 'hijo', que: 'su tabla' }]);
    expect(loDeAhora(sucesos)).toEqual({ pagina: null, conFallo: false, copia: null });
  });
});

describe('en todas las historias', () => {
  it('los marcos ocupados son los que dice el motor', () => {
    for (const { estado } of TODOS) {
      const ocupados = marcosOcupados(estado);
      expect(motor.examinar(estado, 'ram')?.valor).toMatch(
        new RegExp(`^${ocupados} marcos? ocupados? de 8$`, 'u'),
      );
    }
  });

  it('las páginas y los marcos se examinan con el nombre que les da el dibujo', () => {
    for (const { estado } of TODOS) {
      estado.marcos.forEach((_, marco) => {
        expect(motor.examinar(estado, idDeMarco(marco))).not.toBeNull();
      });
      estado.padre.entradas.forEach((_, pagina) => {
        expect(motor.examinar(estado, idDePagina('padre', pagina))).not.toBeNull();
      });
    }
  });

  it('en un marco que usa alguien se sabe quién ha escrito', () => {
    for (const { estado } of TODOS) {
      for (const { usos, valor } of estado.marcos.slice(1)) {
        if (usos > 0) expect(deQuienEs(valor)).not.toBeNull();
      }
    }
    expect(deQuienEs(0)).toBeNull();
  });
});
