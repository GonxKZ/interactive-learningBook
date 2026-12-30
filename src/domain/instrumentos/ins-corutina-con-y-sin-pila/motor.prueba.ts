import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { mesaDeLasCorutinas } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const TODAS = ['entrega', 'envuelve', 'corta', 'pesa', 'elige'];

interface Historia {
  readonly estados: readonly Estado[];
  readonly textos: readonly string[];
}
function seguir(desde: Estado): Historia {
  const estados = [desde];
  const textos: string[] = [];
  for (;;) {
    const ahora = estados.at(-1);
    const accion = ahora === undefined ? null : motor.siguiente(ahora);
    if (ahora === undefined || accion === null) return { estados, textos };
    const { estado, sucesos } = motor.reducir(ahora, accion);
    estados.push(estado);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
}
const historia = (auxiliares: number, corutinas: readonly string[] = []): Historia =>
  seguir(motor.iniciar({ auxiliares, corutinas }));
const final = (auxiliares: number, corutinas?: readonly string[]): Estado => {
  const suyo = historia(auxiliares, corutinas).estados.at(-1);
  if (suyo === undefined) throw new Error('No hay final');
  return suyo;
};
/** El estado de la primera vez que el valor ha salido, o de cuando no ha podido salir. */
const alCeder = (auxiliares: number, corutinas?: readonly string[]): Estado => {
  const { estados } = historia(auxiliares, corutinas);
  const suyo = estados.find(({ con }) => con.entregando !== null);
  if (suyo === undefined) throw new Error('No ha cedido nadie');
  return suyo;
};
function pieza(estado: Estado, id: string): PiezaViva {
  const suya = motor.examinar(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}

describe('cuando cede el propio productor', () => {
  it('las dos máquinas entregan lo mismo', () => {
    const { con, sin } = final(0);
    expect(con.recibido).toEqual(['pan', 'queso']);
    expect(sin.recibido).toEqual(['pan', 'queso']);
    expect([con.acabada, sin.acabada]).toEqual([true, true]);
  });

  it('una guarda un marco en su pila y la otra, un objeto', () => {
    const { con, sin } = alCeder(0);
    expect(con).toMatchObject({ marcos: ['productor'], corre: 'consumidor' });
    expect(sin).toMatchObject({ marcos: [], objetos: ['productor'], corre: 'consumidor' });
  });
});

describe('cuando cede una función corriente a la que se ha llamado', () => {
  it('con pila da igual', () => {
    expect(alCeder(2).con.marcos).toEqual(['productor', 'envuelve', 'entrega']);
    expect(final(2).con.recibido).toEqual(['pan', 'queso']);
  });

  it('sin pila no puede parar, porque su marco es de la pila del consumidor', () => {
    const { sin } = alCeder(1);
    expect(sin).toMatchObject({
      marcos: ['productor', 'entrega'],
      objetos: ['productor'],
      fallo: { en: 'entrega', porque: 'no-puede-parar' },
    });
    expect(final(1).sin.recibido).toEqual([]);
  });

  it('con cambiar solo la que cede no basta si hay otra en medio', () => {
    const { sin } = final(2, ['entrega']);
    expect(sin.fallo).toEqual({ en: 'envuelve', porque: 'no-puede-esperar' });
  });

  it('hay que cambiarlas todas', () => {
    for (let auxiliares = 1; auxiliares <= 5; auxiliares += 1) {
      const todas = TODAS.slice(0, auxiliares);
      expect(final(auxiliares, todas).sin.recibido).toEqual(['pan', 'queso']);
      for (const falta of todas) {
        const { fallo } = final(
          auxiliares,
          todas.filter((una) => una !== falta),
        ).sin;
        expect(fallo?.en).toBe(falta);
      }
    }
  });
});

describe('lo que guarda cada una', () => {
  it('crece igual, un marco o un objeto por función', () => {
    for (const auxiliares of [0, 1, 5]) {
      const { con, sin } = alCeder(auxiliares, TODAS);
      expect([con.marcos.length, sin.objetos.length]).toEqual([auxiliares + 1, auxiliares + 1]);
    }
  });

  it('para que salga un valor, una cambia de pila y en la otra vuelven todas', () => {
    expect(alCeder(5, TODAS).con.vueltas).toBe(1);
    expect(alCeder(5, TODAS).sin.vueltas).toBe(6);
  });
});

describe('cada paso se cuenta', () => {
  it('con una auxiliar corriente', () => {
    expect(historia(1).textos).toEqual([
      'Se crea la corutina. Con pila, reserva una entera para ella. Sin pila, pide un objeto en el montón donde cabe lo de `productor`.',
      'El consumidor la hace seguir. Con pila, se cambia a la suya. Sin pila, `productor` se ejecuta en la del consumidor.',
      '`productor` llama a `entrega`. Con pila, su marco va encima del anterior. Sin pila también, pero esa pila es del consumidor.',
      '`entrega` cede «pan». Con pila se cambia de pila, y los 2 marcos se quedan donde estaban. Sin pila no puede parar. Su marco está en la pila del consumidor, que la necesita para seguir.',
      'El consumidor usa «pan». En la máquina sin pila no ha llegado nada.',
      'El consumidor la hace seguir y continúa en `entrega`, que acaba. El productor da otra vuelta y la llama otra vez.',
      '`entrega` cede «queso». Con pila se cambia de pila, y los 2 marcos se quedan donde estaban.',
      'El consumidor usa «queso».',
      'El consumidor la hace seguir por última vez. El productor acaba, y se libera lo que se había guardado.',
    ]);
  });

  it('con dos que sí pueden parar', () => {
    const { textos } = historia(2, TODAS);
    expect(textos[2]).toBe(
      '`productor` llama a `envuelve`, y así hasta `entrega`. Con pila, cada marco va encima del anterior. Sin pila, cada función tiene su propio objeto, y la que llama espera a la llamada.',
    );
    expect(textos[3]).toBe(
      '`entrega` cede «pan». Con pila se cambia de pila, y los 3 marcos se quedan donde estaban. Sin pila vuelven 3 funciones, una detrás de otra, y lo suyo se queda en sus objetos.',
    );
  });

  it('si la de en medio no puede esperar, el error es suyo', () => {
    expect(historia(2, ['entrega']).textos[2]).toBe(
      '`productor` llama a `envuelve`, y así hasta `entrega`. Con pila, cada marco va encima del anterior. Sin pila hay un error en `envuelve`. Para esperar a una función que se para, tendría que poder pararse ella.',
    );
  });
});

describe('cambiar una función', () => {
  it('empieza otra vez con el programa cambiado', () => {
    const roto = final(1);
    const { estado, sucesos } = motor.reducir(roto, { tipo: 'convertir', funcion: 'entrega' });
    expect(estado).toEqual(motor.iniciar({ auxiliares: 1, corutinas: ['entrega'] }));
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      '`entrega` pasa a ser una corutina, y quien la llama espera a que acabe. El programa empieza otra vez.',
    ]);
    const vuelta = motor.reducir(estado, { tipo: 'convertir', funcion: 'entrega' });
    expect(vuelta.estado).toEqual(motor.iniciar({ auxiliares: 1, corutinas: [] }));
    expect(vuelta.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      '`entrega` vuelve a ser una función corriente. El programa empieza otra vez.',
    ]);
  });

  it('no se puede con el productor, que ya lo es, ni con una que no está', () => {
    for (const funcion of ['productor', 'corta', 'nadie']) {
      const inicio = motor.iniciar({ auxiliares: 1, corutinas: [] });
      expect(motor.reducir(inicio, { tipo: 'convertir', funcion }).estado).toEqual(inicio);
    }
  });
});

describe('las piezas', () => {
  it('cuentan los marcos y los objetos', () => {
    const estado = alCeder(2, TODAS);
    expect(pieza(estado, 'pila-propia').valor).toBe('3 marcos');
    expect(pieza(estado, 'pila-del-consumidor').valor).toBe('1 marco');
    expect(pieza(estado, 'monton').valor).toBe('3 objetos');
    expect(pieza(estado, 'funcion/entrega').valor).toBe('corutina');
    expect(pieza(estado, 'funcion/productor').valor).toBe('corutina');
    expect(pieza(alCeder(2), 'funcion/entrega').valor).toBe('función corriente');
  });

  it('un objeto dice a cuál espera', () => {
    const { relaciones } = pieza(alCeder(2, TODAS), 'monton/envuelve');
    expect(relaciones).toMatchObject([{ tipo: 'espera', hacia: 'monton/entrega' }]);
  });
});

it('lo que no cabe se queda en lo más cercano', () => {
  const raras: Configuracion = { auxiliares: 9.4, corutinas: ['entrega', 'nadie'] };
  const { auxiliares, corutinas } = motor.iniciar(raras);
  expect([auxiliares, corutinas]).toEqual([5, ['entrega']]);
  expect(motor.iniciar({ auxiliares: Number.NaN, corutinas: [] }).auxiliares).toBe(0);
});

it.each(mesaDeLasCorutinas.escenarios.map((escena) => [escena.id, escena] as const))(
  'la escena %s cabe en su horizonte',
  (_, { configuracion, horizonte }) => {
    expect(seguir(motor.iniciar(configuracion)).textos.length).toBeLessThanOrEqual(horizonte);
  },
);
