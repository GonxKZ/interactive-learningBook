import { describe, expect, it } from 'vitest';
import { elFinal, saldosDe } from './aries.ts';
import { loQueDebe, mesaDeRecuperar } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor } = mesaDeRecuperar;
const SIGUE: Accion = { tipo: 'sigue' };
const CORTA: Accion = { tipo: 'corta' };
const veces = (cuantas: number): readonly Accion[] => Array.from({ length: cuantas }, () => SIGUE);

const hacer = (desde: Estado, ...acciones: readonly Accion[]) => {
  let estado = desde;
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const hastaElFinal = (desde: Estado) => {
  const textos: string[] = [];
  let estado = desde;
  while (motor.siguiente(estado) !== null) {
    const da = hacer(estado, SIGUE);
    ({ estado } = da);
    textos.push(...da.textos);
  }
  return { estado, textos };
};
const compensaciones = ({ aries }: Estado): number =>
  aries.registro.filter(({ clase }) => clase === 'compensa').length;
const hasta = (desde: Estado, para: (estado: Estado) => boolean): Estado => {
  let estado = desde;
  while (!para(estado)) ({ estado } = hacer(estado, SIGUE));
  return estado;
};

describe('la historia del capítulo', () => {
  const { estado, textos } = hastaElFinal(motor.iniciar({ historia: 'capitulo' }));

  it('se cuenta lo que se apunta, y qué vuelve al disco cuando no cabe', () => {
    expect(textos.slice(0, 4)).toEqual([
      'T1 quita 30 a ana. Se apunta en el 1, y la página cambia solo en la memoria.',
      'T2 quita 50 a eva. Se apunta en el 2, y la página cambia solo en la memoria.',
      'T1 pone 30 a caro. Se apunta en el 3, y la página cambia solo en la memoria. En la memoria no caben tres, y la página 0 vuelve al disco, y antes que ella el registro, hasta el 2.',
      'T1 confirma. El registro llega al disco hasta el 4, y ya no se puede perder.',
    ]);
  });
  it('al irse la luz se pierde el apunte de la T5', () => {
    expect(textos).toContain(
      'Se va la luz. Se pierden la memoria y las dos tablas, y un apunte que no había llegado al disco.',
    );
  });
  it('se rehace también lo de quien no confirmó, y después se deshace', () => {
    expect(textos).toContain(
      'A la página 1 le falta el 14, y se repite. Es de la T2, que no confirmó, y da igual: primero se rehace todo.',
    );
    expect(textos).toContain(
      'Se deshace el 14 de la T2. Es otro cambio, y se apunta en el 17, que dice por dónde seguir, el 11.',
    );
  });
  it('quedan los saldos del capítulo', () => {
    expect(textos.at(-1)).toMatch(/Queda ana 70, bea 100, caro 130, dani 95, eva 100 y fran 110\.$/u);
    expect(motor.examinar(estado, 'fase')?.valor).toBe('recuperada');
  });
});

describe('el ejercicio de cortar mientras se deshace', () => {
  const conDos = hasta(motor.iniciar({ historia: 'cuatro-cambios' }), (uno) => compensaciones(uno) === 2);

  it('el segundo intento escribe otras dos', () => {
    const { estado } = hastaElFinal(hacer(conDos, CORTA).estado);
    expect(compensaciones(estado)).toBe(4);
    expect(saldosDe(estado.aries)).toEqual(loQueDebe(estado));
  });
  it('un tercer corte sin que haya dado tiempo a escribir ninguna no cambia nada', () => {
    const otraVez = hacer(conDos, CORTA, ...veces(4), CORTA).estado;
    expect(otraVez.cortes).toBe(3);
    expect(elFinal(otraVez.aries)).toBe(elFinal(conDos.aries));
    expect(compensaciones(hastaElFinal(otraVez).estado)).toBe(4);
  });
  it('la compensación dice por dónde seguir', () => {
    const deshace = hasta(hacer(conDos, CORTA).estado, ({ fase }) => fase === 'deshace');
    expect(hacer(deshace, SIGUE).textos).toEqual([
      'El último de la T1 es el 8, una compensación. Dice que siga por el 2, y lo de después ya está deshecho.',
    ]);
  });
});

it('se corte donde se corte, y vuelva a cortarse donde sea, queda lo que confirmó', () => {
  for (const historia of ['capitulo', 'cuatro-cambios'] as const) {
    const configuracion: Configuracion = { historia };
    const largo = hastaElFinal(motor.iniciar(configuracion)).textos.length;
    for (let primero = 1; primero < largo; primero += 1) {
      const cortada = hacer(motor.iniciar(configuracion), ...veces(primero), CORTA).estado;
      for (let segundo = 1; segundo < 40; segundo += 3) {
        const { estado } = hastaElFinal(hacer(cortada, ...veces(segundo), CORTA).estado);
        expect(saldosDe(estado.aries), `${historia}, ${primero} y ${segundo}`).toEqual(loQueDebe(estado));
      }
    }
  }
});

it('sin luz o ya recuperada, cortar no hace nada', () => {
  const { estado } = hacer(motor.iniciar({ historia: 'cuatro-cambios' }), SIGUE, CORTA);
  const otra = hacer(estado, CORTA);
  expect(otra.estado).toBe(estado);
  expect(otra.textos).toEqual(['Aquí eso no cambia nada.']);
});
