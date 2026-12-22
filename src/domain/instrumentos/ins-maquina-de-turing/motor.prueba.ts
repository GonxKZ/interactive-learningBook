import { describe, expect, it } from 'vitest';
import { idaYVuelta } from './catalogo.ts';
import { ajustarNumero, mesaDeTuring } from './instrumento.ts';
import type { Maquina } from './maquina.ts';
import { SE_PARA } from './maquina.ts';
import type { Accion } from './motor.ts';
import { motor } from './motor.ts';

const PASO: Accion = { tipo: 'paso' };
const escena = (id: string): Maquina => {
  const suya = mesaDeTuring.escenarios.find((una) => una.id === id);
  if (suya === undefined) throw new Error(`Falta la escena «${id}»`);
  return suya.configuracion;
};
const tras = (maquina: Maquina, acciones: readonly Accion[]) => {
  let estado = motor.iniciar(maquina);
  let textos: readonly string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    estado = paso.estado;
    textos = paso.sucesos.map((suceso) => motor.narrar(suceso).texto);
  }
  return { estado, textos };
};
const pasos = (cuantos: number): readonly Accion[] => Array.from({ length: cuantos }, () => PASO);
const pieza = ({ estado }: ReturnType<typeof tras>, id: string) => {
  const viva = motor.examinar(estado, id);
  if (viva === null) throw new Error(`No existe «${id}»`);
  return viva;
};

describe('la máquina del 0 y el 1, paso a paso', () => {
  const ceroUno = escena('cero-uno');

  it('en ocho pasos escribe lo que dice el capítulo', () => {
    expect(pieza(tras(ceroUno, pasos(8)), 'cinta').valor).toBe('`0_1_0_1__`');
  });

  it('cuenta qué lee, qué fila sigue y qué hace', () => {
    expect(tras(ceroUno, pasos(1)).textos).toEqual([
      'En el estado b lee la casilla 0, que está en blanco. La fila 1 dice que escriba un 0, vaya a la derecha y pase al estado c.',
    ]);
    expect(tras(ceroUno, pasos(2)).textos).toEqual([
      'En el estado c lee la casilla 1, que está en blanco. La fila 2 dice que la deje como está, vaya a la derecha y pase al estado e.',
    ]);
  });

  it('la cabeza va de casilla en casilla y sigue siendo la misma', () => {
    expect(pieza(tras(ceroUno, []), 'cabeza').padre).toBe('casilla-0');
    const despues = tras(ceroUno, pasos(3));
    expect(pieza(despues, 'cabeza').padre).toBe('casilla-3');
    expect(pieza(despues, 'casilla-3').partes).toEqual(['cabeza']);
    expect(pieza(despues, 'cabeza/estado').valor).toBe('f');
  });

  it('la fila que toca lo dice, y las demás no', () => {
    const despues = tras(ceroUno, pasos(2));
    expect(pieza(despues, 'tabla/fila-3').explicacion).toBe(
      'En el estado e, si la casilla está en blanco, escribe un 1, va a la derecha y pasa al estado f. Es la que toca ahora.',
    );
    expect(pieza(despues, 'tabla/fila-1').explicacion).not.toContain('toca ahora');
    expect(pieza(despues, 'cabeza').relaciones.map(({ hacia }) => hacia)).toEqual(['tabla/fila-3']);
  });

  it('no acaba nunca', () => {
    expect(motor.siguiente(tras(ceroUno, pasos(200)).estado)).toEqual(PASO);
  });
});

describe('sumar uno', () => {
  const sumar = escena('sumar-uno');

  it('con 1299 da tres pasos y deja 1300', () => {
    const final = tras(sumar, pasos(3));
    expect(pieza(final, 'cinta').valor).toBe('`1300`');
    expect(final.textos.at(-1)).toBe('Se ha parado después de 3 pasos.');
    expect(motor.siguiente(final.estado)).toBeNull();
    expect(pieza(final, 'cabeza/estado').valor).toBe('parada');
    expect(pieza(final, 'cabeza').relaciones).toEqual([]);
  });

  it('con 999 sale de las cifras que había y escribe un 1 delante', () => {
    const numero = ajustarNumero('999');
    if ('error' in numero) throw new Error(numero.error);
    const final = tras(numero, pasos(4));
    expect(pieza(final, 'cinta').valor).toBe('`_1000`');
    expect(pieza(final, 'casilla-menos-1').valor).toBe('1');
    expect(final.textos[0]).toBe(
      'En el estado a lee la casilla −1, que está en blanco. La fila 11 dice que escriba un 1, vaya a la izquierda y se pare.',
    );
  });

  it('un paso más, y dice que ya se había parado', () => {
    const final = tras(sumar, pasos(3));
    expect(motor.reducir(final.estado, PASO)).toEqual({
      estado: final.estado,
      sucesos: [{ tipo: 'ya-parada' }],
    });
  });

  it('solo admite números que quepan en la página', () => {
    expect(ajustarNumero('')).toEqual({ error: 'Escribe un número de 1 a 12 cifras.' });
    expect(ajustarNumero('12a')).toEqual({ error: 'Escribe un número de 1 a 12 cifras.' });
    expect(ajustarNumero('1234567890123')).toEqual({ error: 'Escribe un número de 1 a 12 cifras.' });
    expect(ajustarNumero('000000000000')).toMatchObject({ entrada: '000000000000' });
  });
});

describe('cuando la máquina no sigue', () => {
  it('se da cuenta de que ha vuelto a la misma configuración', () => {
    const final = tras(idaYVuelta, pasos(3));
    expect(final.textos.at(-1)).toBe(
      'Estado, cabeza y cinta están igual que en el paso 1. Desde aquí repetirá lo mismo cada 2 pasos y no se parará nunca.',
    );
    expect(motor.siguiente(final.estado)).toBeNull();
  });

  it('si no hay ninguna fila para lo que ve, se para ahí', () => {
    const final = tras({ ...idaYVuelta, entrada: '7' }, pasos(1));
    expect(final.textos).toEqual([
      'En el estado a lee la casilla 0, que tiene un 7. No hay ninguna fila para eso, así que se para.',
    ]);
    expect(pieza(final, 'cabeza').explicacion).toBe(
      'Está sobre la casilla 0, que tiene un 7. Se ha parado porque ninguna fila dice qué hacer.',
    );
  });
});

describe('escribir en la cinta con la mano', () => {
  const sumar = escena('sumar-uno');
  const escribir = (casilla: number, simbolo: string): Accion => ({ tipo: 'escribir', casilla, simbolo });

  it('cambia la casilla y nada más', () => {
    const cambiada = tras(sumar, [escribir(3, '5')]);
    expect(cambiada.textos).toEqual(['Ahora la casilla 3 tiene un 5.']);
    expect(pieza(cambiada, 'cinta').valor).toBe('`1295`');
    expect(pieza(tras(sumar, [escribir(3, '5'), PASO]), 'cinta').valor).toBe('`1296`');
  });

  it('borrarla también es escribir', () => {
    expect(tras(sumar, [escribir(0, ' ')]).textos).toEqual(['Ahora la casilla 0 está en blanco.']);
  });

  it('una máquina que se había quedado sin fila puede seguir', () => {
    const parada = tras({ ...idaYVuelta, entrada: '7' }, pasos(1));
    const { estado } = motor.reducir(parada.estado, escribir(0, ' '));
    expect(estado.fin).toBeNull();
    expect(motor.siguiente(estado)).toEqual(PASO);
  });

  it('una que se ha parado porque lo decía su tabla, no', () => {
    const final = tras(sumar, [...pasos(3), escribir(0, '7')]);
    expect(final.estado.estado).toBe(SE_PARA);
    expect(motor.siguiente(final.estado)).toBeNull();
  });

  it('olvida lo que recordaba: lo de antes ya no sirve para decir que se repite', () => {
    const final = tras(idaYVuelta, [...pasos(2), escribir(5, ' '), escribir(5, '1'), PASO]);
    expect(final.estado.fin).toBeNull();
  });

  it('se anuncia antes de hacerlo', () => {
    const { estado } = tras(sumar, []);
    expect(motor.describir(escribir(-1, '7'), estado)).toBe('Se escribe 7 en la casilla −1');
    expect(motor.describir(escribir(0, ' '), estado)).toBe('Se borra la casilla 0');
    expect(motor.describir(escribir(0.5, '7'), estado)).toBe('Se escribe en una casilla que no existe');
    expect(motor.describir(escribir(0, ''), estado)).toBe('Se escribe algo que no cabe en una casilla');
    expect(motor.describir(PASO, estado)).toBe('Sigue la fila 1 de la tabla');
  });

  it('explica por qué no se puede', () => {
    const { estado } = tras(sumar, []);
    const contar = (accion: Accion) => {
      const paso = motor.reducir(estado, accion);
      expect(paso.estado).toBe(estado);
      return paso.sucesos.map((suceso) => motor.narrar(suceso).texto);
    };
    expect(contar(escribir(0, '1'))).toEqual(['La casilla 0 ya estaba así.']);
    expect(contar(escribir(0, '12'))).toEqual([
      'En una casilla cabe un solo símbolo, una letra o una cifra.',
    ]);
    expect(contar(escribir(0, '?'))).toEqual(['En una casilla cabe un solo símbolo, una letra o una cifra.']);
    expect(contar(escribir(0.5, '1'))).toEqual(['No hay medias casillas.']);
    expect(contar(escribir(400, '1'))).toEqual(['La casilla 400 queda fuera de lo que se ve aquí.']);
  });
});
