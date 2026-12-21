import { describe, expect, it } from 'vitest';
import { dosHilos, motorDeCuenta } from './_pruebas/cuenta.ts';
import type { MotorDeCuenta } from './_pruebas/cuenta.ts';
import { crearExaminador, historiaDePieza, origenDePieza } from './examen.ts';
import { alargar, empezar } from './pista.ts';

const pista = alargar(
  motorDeCuenta,
  empezar(motorDeCuenta, dosHilos, dosHilos.configuracion),
  dosHilos.horizonte,
  100,
);

describe('el examinador', () => {
  it('examina cada pieza una sola vez por estado', () => {
    let veces = 0;
    const examinador = crearExaminador({
      ...motorDeCuenta,
      examinar: (estado, id) => {
        veces += 1;
        return motorDeCuenta.examinar(estado, id);
      },
    });
    expect(examinador.examinar(pista.partida, 'cuenta')?.valor).toBe('0');
    expect(examinador.examinar(pista.partida, 'cuenta')?.valor).toBe('0');
    expect(examinador.examinar(pista.partida, 'nada')).toBeNull();
    expect(examinador.examinar(pista.partida, 'nada')).toBeNull();
    expect(veces).toBe(2);
  });

  it('dice si un paso ha cambiado la pieza', () => {
    const { haCambiado } = crearExaminador(motorDeCuenta);
    const [primero, segundo, tercero] = pista.pasos;
    if (primero === undefined || segundo === undefined || tercero === undefined)
      throw new Error('Faltan pasos');
    expect(haCambiado(pista.partida, primero.estado, 'cuenta')).toBe(true);
    expect(haCambiado(pista.partida, primero.estado, 'hilo-2')).toBe(false);
    expect(haCambiado(segundo.estado, tercero.estado, 'hilo-2')).toBe(true);
  });

  it('recorre todas las piezas, cada parte detrás de quien la contiene', () => {
    expect(
      crearExaminador(motorDeCuenta)
        .todas(pista.partida)
        .map(({ id }) => id),
    ).toEqual(['cuenta', 'hilos', 'hilo-1', 'hilo-2']);
  });

  it('no se pierde si una pieza se contiene a sí misma', () => {
    const enBucle: MotorDeCuenta = {
      ...motorDeCuenta,
      examinar: (estado, id) => {
        const pieza = motorDeCuenta.examinar(estado, id);
        return pieza === null ? null : { ...pieza, partes: ['cuenta', 'hilos'] };
      },
    };
    expect(
      crearExaminador(enBucle)
        .todas(pista.partida)
        .map(({ id }) => id),
    ).toEqual(['cuenta', 'hilos']);
  });

  it('lee cada vínculo desde los dos extremos', () => {
    const { vinculos } = crearExaminador(motorDeCuenta);
    expect(vinculos(pista.partida, 'hilo-1')).toEqual([
      {
        sentido: 'sale',
        otra: 'cuenta',
        nombre: 'La cuenta',
        relacion: { tipo: 'alimenta', hacia: 'cuenta', explicacion: 'Cada vuelta suma uno a la cuenta.' },
      },
    ]);
    expect(
      vinculos(pista.partida, 'cuenta').map(({ sentido, otra, nombre }) => [sentido, otra, nombre]),
    ).toEqual([
      ['llega', 'hilo-1', 'Hilo 1'],
      ['llega', 'hilo-2', 'Hilo 2'],
    ]);
    expect(vinculos(pista.partida, 'nada')).toEqual([]);
  });

  it('no busca aquí lo que está en otra lámina', () => {
    const conLamina: MotorDeCuenta = {
      ...motorDeCuenta,
      examinar: (estado, id) => {
        const pieza = motorDeCuenta.examinar(estado, id);
        return pieza?.id !== 'hilo-1'
          ? pieza
          : {
              ...pieza,
              relaciones: [
                { tipo: 'apunta', hacia: 'cuenta', enLamina: 'lam-cpu', explicacion: 'Es otra cuenta.' },
              ],
            };
      },
    };
    const { vinculos } = crearExaminador(conLamina);
    expect(vinculos(pista.partida, 'hilo-1')).toMatchObject([
      { sentido: 'sale', otra: 'cuenta', nombre: null },
    ]);
    expect(vinculos(pista.partida, 'cuenta').map(({ otra }) => otra)).toEqual(['hilo-2']);
  });
});

describe('qué paso la dejó así', () => {
  it('encuentra el último que la cambió, con lo que le pasó a ella', () => {
    expect(origenDePieza(motorDeCuenta, pista, 'hilo-1', 4)).toEqual({
      paso: 2,
      accion: 'El hilo 1 suma uno',
      propio: false,
      textos: ['El hilo 1 suma uno y la cuenta pasa a 2.'],
    });
    expect(origenDePieza(motorDeCuenta, pista, 'cuenta', 3)?.paso).toBe(3);
  });

  it('no mira más allá del paso que se está viendo', () => {
    expect(origenDePieza(motorDeCuenta, pista, 'hilo-2', 2)).toBeNull();
    expect(origenDePieza(motorDeCuenta, pista, 'hilo-2', 3)?.paso).toBe(3);
  });

  it('cuenta la historia entera de una pieza', () => {
    expect(historiaDePieza(motorDeCuenta, pista, 'hilo-1', 4).map(({ paso }) => paso)).toEqual([1, 2]);
    expect(historiaDePieza(motorDeCuenta, pista, 'cuenta', 99).map(({ paso }) => paso)).toEqual([1, 2, 3, 4]);
  });

  it('si la narración no dice a qué piezas afecta, la da entera', () => {
    const callado: MotorDeCuenta = { ...motorDeCuenta, narrar: () => ({ texto: 'Alguien suma uno.' }) };
    expect(origenDePieza(callado, pista, 'hilo-1', 1)?.textos).toEqual(['Alguien suma uno.']);
  });

  it('con varios sucesos, deja solo los que hablan de la pieza', () => {
    const doble: MotorDeCuenta = {
      ...motorDeCuenta,
      reducir: (estado, accion) => {
        const { estado: nuevo, sucesos } = motorDeCuenta.reducir(estado, accion);
        return { estado: nuevo, sucesos: [...sucesos, { tipo: 'no-existe', hilo: 7 }] };
      },
      narrar: (suceso) =>
        suceso.tipo === 'no-existe'
          ? { texto: 'Esto va con otra.', piezas: ['otra'] }
          : motorDeCuenta.narrar(suceso),
    };
    const suya = alargar(doble, empezar(doble, dosHilos, dosHilos.configuracion), 10, 100);
    expect(origenDePieza(doble, suya, 'hilo-1', 1)?.textos).toEqual([
      'El hilo 1 suma uno y la cuenta pasa a 1.',
    ]);
  });
});
