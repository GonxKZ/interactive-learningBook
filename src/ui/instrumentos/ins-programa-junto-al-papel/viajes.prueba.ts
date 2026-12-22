import { describe, expect, it } from 'vitest';
import { mesaDelPrograma } from '#dominio/instrumentos/ins-programa-junto-al-papel/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-programa-junto-al-papel/motor.ts';
import type {
  Accion,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-programa-junto-al-papel/motor.ts';
import { viajesDe } from './viajes.ts';

const CONFIGURACION: Configuracion = { donde: 1, preguntas: 'en-orden', ritmo: 'sentencia' };

function dar(anterior: Estado, tipo: Accion['tipo'] = 'sentencia') {
  const { estado, sucesos } = motor.reducir(anterior, { tipo });
  return { anterior, estado, sucesos };
}

/** El paso en el que se ejecuta la primera sentencia que cumple algo. */
function elPaso(cumple: (paso: ReturnType<typeof dar>) => boolean, configuracion = CONFIGURACION) {
  let paso = dar(motor.iniciar(configuracion));
  while (!cumple(paso)) paso = dar(paso.estado);
  return paso;
}

const enLaLinea = (linea: number, clase: string) =>
  viajesDe(
    elPaso(({ sucesos: [suceso] }) => suceso?.clase === clase && 'linea' in suceso && suceso.linea === linea),
  );

describe('de dónde sale cada dato', () => {
  it('lo que está escrito en el programa sale de su línea', () => {
    expect(enLaLinea(19, 'crea')).toEqual([{ desde: 'linea', hacia: 'llamada-1/pasos', que: '10' }]);
    expect(enLaLinea(71, 'guarda')).toEqual([{ desde: 'linea', hacia: 'llamada-1/fila/0', que: `'.'` }]);
    expect(enLaLinea(51, 'guarda')).toEqual([{ desde: 'linea', hacia: 'llamada-1/caja/0/x', que: '0' }]);
  });

  it('una lista entera no viaja, que no se podría leer', () => {
    expect(enLaLinea(17, 'crea')).toEqual([]);
    expect(enLaLinea(21, 'crea')).toEqual([]);
  });

  it('una cuenta junta los datos que necesita, aunque los lea por un puntero', () => {
    expect(enLaLinea(58, 'crea')).toEqual([
      { desde: 'llamada-1/caja/0/x', hacia: 'llamada-3/nueva', que: '0' },
      { desde: 'llamada-1/caja/0/v', hacia: 'llamada-3/nueva', que: '1' },
    ]);
    expect(enLaLinea(39, 'crea')).toEqual([
      { desde: 'llamada-1/suma', hacia: 'llamada-1/media', que: '17' },
      { desde: 'llamada-1/n', hacia: 'llamada-1/media', que: '4' },
    ]);
  });

  it('lo que ya estaba en la variable no tiene que ir a ninguna parte', () => {
    expect(enLaLinea(34, 'guarda')).toEqual([
      { desde: 'llamada-1/caja/0/x', hacia: 'llamada-1/suma', que: '8' },
    ]);
    expect(enLaLinea(60, 'guarda')).toEqual([]);
  });

  it('una condición mira cada dato una vez', () => {
    expect(enLaLinea(59, 'mira')).toEqual([{ desde: 'llamada-3/nueva', hacia: 'linea', que: '1' }]);
  });
});

describe('al llamar y al volver', () => {
  it('una dirección sale de lo que señala, y un número, de la variable donde estaba', () => {
    expect(enLaLinea(43, 'llama')).toEqual([
      { desde: 'llamada-1/caja/0', hacia: 'llamada-52/caja', que: '&caja[0]' },
      { desde: 'llamada-1/n', hacia: 'llamada-52/n', que: '4' },
      { desde: 'llamada-1/donde', hacia: 'llamada-52/x', que: '1' },
    ]);
  });

  it('lo que se devuelve llega a quien llamó, y de ahí, en el paso siguiente, a su variable', () => {
    const vuelve = elPaso(({ sucesos: [suceso] }) => suceso?.clase === 'devuelve' && suceso.valor === '1');
    expect(viajesDe(vuelve)).toEqual([
      { desde: `llamada-${vuelve.anterior.maquina.llamadas.at(-1)?.id ?? 0}`, hacia: 'llamada-1', que: '1' },
    ]);
    expect(viajesDe(dar(vuelve.estado))).toEqual([
      { desde: 'llamada-1', hacia: 'llamada-1/rebotes', que: '1' },
    ]);
  });

  it('una función que no devuelve nada no manda nada', () => {
    expect(enLaLinea(77, 'devuelve')).toEqual([]);
  });

  it('un puntero nulo llega como lo que es', () => {
    const vuelve = elPaso(
      ({ sucesos: [suceso] }) => suceso?.clase === 'devuelve' && suceso.valor === 'nullptr',
      {
        ...CONFIGURACION,
        donde: 5,
      },
    );
    expect(viajesDe(dar(vuelve.estado))).toEqual([
      { desde: 'llamada-1', hacia: 'llamada-1/p', que: 'nullptr' },
    ]);
  });
});

describe('lo que se escribe', () => {
  it('la fila va de la memoria a la hoja, entera', () => {
    expect(enLaLinea(25, 'imprime')).toEqual([
      { desde: 'llamada-1/fila', hacia: 'hoja/0', que: 'o..o...o.o' },
    ]);
  });

  it('en una vuelta entera del bucle solo se ve la fila que ha dejado', () => {
    const vuelta = { ...CONFIGURACION, ritmo: 'vuelta' } as const;
    const enElBucle = elPaso(({ estado }) => estado.maquina.objetos['1/t'] !== undefined, vuelta).estado;
    expect(viajesDe(dar(enElBucle, 'vuelta'))).toEqual([
      { desde: 'llamada-1/fila', hacia: 'hoja/0', que: 'o..o...o.o' },
    ]);
  });

  it('lo demás va a la última línea escrita', () => {
    expect(enLaLinea(40, 'imprime')).toEqual([{ desde: 'llamada-1/media', hacia: 'salida', que: '4.25' }]);
  });

  it('cuando ya no pasa nada, no viaja nada', () => {
    const acabado = dar(motor.iniciar(CONFIGURACION), 'final').estado;
    expect(viajesDe(dar(acabado))).toEqual([]);
  });
});

it.each(mesaDelPrograma.escenarios)(
  'en «$titulo» todo sale de algo que había y llega a algo que hay',
  (escena) => {
    const configuraciones = [
      escena.configuracion,
      ...(escena.comparar ? [escena.comparar.configuracion] : []),
    ];
    for (const configuracion of configuraciones) {
      let estado = (escena.preparacion ?? []).reduce(
        (previo, accion) => motor.reducir(previo, accion).estado,
        motor.iniciar(configuracion),
      );
      for (let paso = 0; paso < escena.horizonte; paso += 1) {
        const accion = motor.siguiente(estado);
        if (accion === null) break;
        const dado = dar(estado, accion.tipo);
        for (const { desde, hacia } of viajesDe(dado)) {
          expect(motor.examinar(dado.anterior, desde), `${desde} en el paso ${paso}`).not.toBeNull();
          expect(motor.examinar(dado.estado, hacia), `${hacia} en el paso ${paso + 1}`).not.toBeNull();
        }
        ({ estado } = dado);
      }
    }
  },
);
