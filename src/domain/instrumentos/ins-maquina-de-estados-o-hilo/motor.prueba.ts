import { describe, expect, it } from 'vitest';
import type { Accion, Estado } from './motor.ts';
import { motor } from './motor.ts';

/** Lleva una conversación desde el principio, byte a byte. */
function llegan(texto: string): Estado {
  let estado = motor.iniciar({ llegan: [texto] });
  for (const _ of texto) estado = motor.reducir(estado, { tipo: 'llega', conversacion: 1 }).estado;
  return estado;
}

const escribe = (estado: Estado, byte: string, conversacion = 1) =>
  motor.reducir(estado, { tipo: 'escribe', conversacion, byte } satisfies Accion);

describe('una conversación contada de dos maneras', () => {
  it('empieza con las dos versiones esperando una cifra', () => {
    const { conversaciones } = motor.iniciar({ llegan: ['4hola'] });
    expect(conversaciones[0]).toMatchObject({
      pendientes: '4hola',
      maquina: { estado: 'ESPERA_CIFRA', faltan: 0, tiene: 0 },
      hilo: { espera: 'cifra', letras: null, i: null },
    });
  });

  it('a mitad de un mensaje, los datos de una son las variables y la línea de la otra', () => {
    const { conversaciones } = llegan('4ho');
    expect(conversaciones[0]).toMatchObject({
      maquina: { estado: 'ESPERA_LETRA', faltan: 2, tiene: 2 },
      hilo: { espera: 'letra', cifra: '4', letras: 4, i: 2 },
    });
    expect(conversaciones[0]?.maquina.texto.slice(0, 3)).toEqual(['h', 'o', null]);
    expect(conversaciones[0]?.hilo.texto.slice(0, 3)).toEqual(['h', 'o', null]);
  });

  it('al llegar la última letra, las dos entregan y vuelven a esperar una cifra', () => {
    const { conversaciones } = llegan('4hola');
    expect(conversaciones[0]).toMatchObject({
      maquina: { estado: 'ESPERA_CIFRA', entregados: ['hola'] },
      hilo: { espera: 'cifra', i: null, entregados: ['hola'] },
    });
  });

  it('un mensaje corto no borra las letras del anterior que no pisa', () => {
    const { conversaciones } = llegan('4hola3sol');
    expect(conversaciones[0]?.maquina.texto.slice(0, 5)).toEqual(['s', 'o', 'l', 'a', null]);
    expect(conversaciones[0]?.maquina.entregados).toEqual(['hola', 'sol']);
    expect(conversaciones[0]?.hilo.entregados).toEqual(['hola', 'sol']);
  });

  it('dentro de un mensaje, una cifra es una letra más', () => {
    expect(llegan('2a7').conversaciones[0]?.hilo.entregados).toEqual(['a7']);
    expect(llegan('2a7').conversaciones[0]?.maquina.entregados).toEqual(['a7']);
  });
});

describe('quien no cumple el trato', () => {
  it('con un 0, el hilo entrega un mensaje vacío y la máquina se queda esperando letras', () => {
    const { conversaciones } = llegan('0');
    expect(conversaciones[0]).toMatchObject({
      fueraDelTrato: true,
      maquina: { estado: 'ESPERA_LETRA', faltan: 0, entregados: [] },
      hilo: { espera: 'cifra', entregados: [''] },
    });
  });

  it('la máquina que cuenta desde 0 se aleja del 0 y toma por letras todo lo que llega', () => {
    const { conversaciones } = llegan('04hola');
    expect(conversaciones[0]).toMatchObject({
      maquina: { estado: 'ESPERA_LETRA', faltan: -5, tiene: 5, entregados: [], rota: false },
      hilo: { espera: 'cifra', entregados: ['', 'hola'] },
    });
  });

  it('la décima letra cae fuera de `texto`, y desde ahí no se inventa nada', () => {
    const nueve = llegan('0123456789');
    expect(nueve.conversaciones[0]?.maquina).toMatchObject({ tiene: 9, rota: false });
    const { estado, sucesos } = escribe(nueve, 'a');
    expect(estado.conversaciones[0]?.maquina).toMatchObject({ tiene: 9, rota: true });
    expect(sucesos).toContainEqual(
      expect.objectContaining({ tipo: 'fuera-de-texto', quien: 'maquina', byte: 'a' }),
    );
    const despues = escribe(estado, 'b').estado;
    expect(despues.conversaciones[0]?.maquina).toEqual(estado.conversaciones[0]?.maquina);
  });

  it('una letra en lugar de la cifra pide más sitio del que hay a las dos', () => {
    const { conversaciones } = llegan('abcdefghijk');
    expect(conversaciones[0]).toMatchObject({ maquina: { rota: true }, hilo: { rota: true, letras: 49 } });
  });
});

describe('lo que puede hacer el lector', () => {
  it('escribir un byte no gasta los que estaban por llegar', () => {
    const { estado } = escribe(motor.iniciar({ llegan: ['4hola'] }), '2');
    expect(estado.conversaciones[0]).toMatchObject({ pendientes: '4hola', maquina: { faltan: 2 } });
  });

  it.each(['', 'ñ', 'ho', ' ', 'A', '\n'])('no admite %j como byte', (byte) => {
    const estado = motor.iniciar({ llegan: [''] });
    const paso = escribe(estado, byte);
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos).toEqual([{ tipo: 'no-admite' }]);
  });

  it('no hace nada en una conversación que no existe ni cuando ya no llega nada', () => {
    const estado = motor.iniciar({ llegan: [''] });
    expect(escribe(estado, 'a', 2).sucesos).toEqual([{ tipo: 'no-existe', conversacion: 2 }]);
    expect(motor.reducir(estado, { tipo: 'llega', conversacion: 1 })).toEqual({
      estado,
      sucesos: [{ tipo: 'nada-por-llegar', conversacion: 1 }],
    });
  });
});

describe('el orden de llegada', () => {
  it('con dos conversaciones, le toca a la que tiene más por llegar, y si empatan, a la primera', () => {
    let estado = motor.iniciar({ llegan: ['1a', '1b'] });
    const orden: number[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      orden.push(accion.conversacion);
      estado = motor.reducir(estado, accion).estado;
    }
    expect(orden).toEqual([1, 2, 1, 2]);
  });
});

/** Todo lo que se cuenta al escribir un texto, byte a byte. */
function contado(texto: string): readonly string[] {
  let estado = motor.iniciar({ llegan: [''] });
  return Array.from(texto).flatMap((byte) => {
    const paso = escribe(estado, byte);
    estado = paso.estado;
    return paso.sucesos.map((suceso) => motor.narrar(suceso).texto);
  });
}

describe('lo que se cuenta', () => {
  it('cuenta un mensaje corto desde los dos lados', () => {
    expect(contado('2si')).toEqual([
      'La máquina lee «2», pone `faltan` a 2 y pasa a `ESPERA_LETRA`.',
      'El hilo despierta con «2», entra en el `for` y se duerme en el segundo `read`.',
      'La máquina guarda la «s» en `texto[0]` y deja `faltan` en 1.',
      'El hilo despierta, tiene la «s» en `texto[0]` y vuelve a dormirse en el mismo `read`.',
      'La máquina guarda la «i» en `texto[1]` y deja `faltan` en 0.',
      '`faltan` ha llegado a 0. La máquina entrega «si» y vuelve a `ESPERA_CIFRA`.',
      'El hilo despierta con la «i» en `texto[1]` y sale del `for`.',
      'El hilo entrega «si» y se duerme en el primer `read`.',
    ]);
  });

  it('cuenta el mensaje vacío del hilo', () => {
    expect(contado('0').slice(1)).toEqual([
      'El hilo despierta con «0», y el `for` da cero vueltas.',
      'El hilo entrega un mensaje vacío y se duerme en el primer `read`.',
    ]);
  });

  it('cuenta que las dos se salen de `texto` y que después no se sabe', () => {
    expect(contado('abcdefghijkl').slice(-4)).toEqual([
      'La máquina escribe la «k» en `texto[9]`, que no existe. Desde aquí el comportamiento es indefinido.',
      'El hilo ha pedido que la «k» caiga en `texto[9]`, que no existe. Desde aquí el comportamiento es indefinido.',
      'La máquina ya había escrito fuera de `texto`. No se puede decir qué hace.',
      'El hilo ya había escrito fuera de `texto`. No se puede decir qué hace.',
    ]);
  });

  it('explica lo que no procede', () => {
    expect(motor.narrar({ tipo: 'no-admite' }).texto).toContain('La eñe no');
    expect(motor.narrar({ tipo: 'no-existe', conversacion: 4 }).texto).toBe('No hay ninguna conversación 4.');
    expect(motor.narrar({ tipo: 'nada-por-llegar', conversacion: 1 }).texto).toBe(
      'En la conversación 1 no queda nada por llegar.',
    );
  });

  it('dice qué va a llegar antes de que llegue', () => {
    const estado = motor.iniciar({ llegan: ['4h', ''] });
    expect(motor.describir({ tipo: 'llega', conversacion: 1 }, estado)).toBe('Llega «4» a la conversación 1');
    expect(motor.describir({ tipo: 'llega', conversacion: 2 }, estado)).toBe(
      'No llega nada a la conversación 2',
    );
    expect(motor.describir({ tipo: 'escribe', conversacion: 2, byte: 'x' }, estado)).toBe(
      'Llega «x» a la conversación 2',
    );
    expect(motor.describir({ tipo: 'escribe', conversacion: 2, byte: 'ñ' }, estado)).toBe(
      'No llega nada a la conversación 2',
    );
  });

  it('señala solo las piezas que han cambiado', () => {
    const { sucesos } = escribe(llegan('4h'), 'o');
    expect(sucesos.map((suceso) => motor.narrar(suceso).piezas)).toEqual([
      ['conversacion-1/maquina/faltan', 'conversacion-1/maquina/tiene', 'conversacion-1/maquina/texto'],
      ['conversacion-1/hilo/i', 'conversacion-1/hilo/texto'],
    ]);
  });
});

/** Nombre y valor de una pieza y de lo que contiene. */
function abierta(estado: Estado, id: string): readonly (readonly [string, string])[] {
  const pieza = motor.examinar(estado, id);
  return pieza === null
    ? []
    : [[pieza.nombre, pieza.valor], ...pieza.partes.flatMap((parte) => abierta(estado, parte))];
}

describe('las piezas', () => {
  it('a mitad de un mensaje se ve cada cosa en su sitio', () => {
    expect(abierta(llegan('4hola3s'), 'conversacion-1')).toEqual([
      ['Conversación 1', 'no queda nada por llegar'],
      ['La máquina de estados', 'espera una letra'],
      ['`estado`', '`ESPERA_LETRA`'],
      ['`faltan`', '2'],
      ['`tiene`', '1'],
      ['`texto`', 's o l a · · · · ·'],
      ['Lo que ha entregado la máquina', '«hola»'],
      ['El hilo', 'duerme en el segundo `read`'],
      ['La línea en la que está parado', '`if (read(e->lectura, &texto[i], 1) != 1)`'],
      ['`cifra`', '«3»'],
      ['`letras`', '3'],
      ['`i`', '1'],
      ['`texto`, en la pila', 's o l a · · · · ·'],
      ['Lo que ha entregado el hilo', '«hola»'],
    ]);
  });

  it('al principio, `letras` e `i` no existen', () => {
    const estado = motor.iniciar({ llegan: ['4hola'] });
    expect(abierta(estado, 'conversacion-1')).toEqual([
      ['Conversación 1', 'por llegar «4hola»'],
      ['La máquina de estados', 'espera una cifra'],
      ['`estado`', '`ESPERA_CIFRA`'],
      ['`faltan`', '0'],
      ['`tiene`', '0'],
      ['`texto`', '· · · · · · · · ·'],
      ['Lo que ha entregado la máquina', 'ninguno'],
      ['El hilo', 'duerme en el primer `read`'],
      ['La línea en la que está parado', '`while (read(e->lectura, &cifra, 1) == 1)`'],
      ['`cifra`', 'sin valor todavía'],
      ['`texto`, en la pila', '· · · · · · · · ·'],
      ['Lo que ha entregado el hilo', 'ninguno'],
    ]);
    expect(motor.examinar(estado, 'conversacion-1/hilo/letras')).toBeNull();
    expect(motor.examinar(estado, 'conversacion-1/hilo/i')).toBeNull();
  });

  it('dice qué variable del hilo hace el papel de cada miembro de la `struct`', () => {
    const parejas = (estado: Estado, parte: string) =>
      motor
        .examinar(estado, `conversacion-1/maquina/${parte}`)
        ?.relaciones.map(({ tipo, hacia }) => [tipo, hacia]);
    const dentro = llegan('4h');
    expect(parejas(dentro, 'estado')).toEqual([
      ['equivale', 'conversacion-1/hilo/linea'],
      ['controla', 'conversacion-1/maquina/texto'],
    ]);
    expect(parejas(dentro, 'faltan')).toEqual([['equivale', 'conversacion-1/hilo/letras']]);
    expect(parejas(dentro, 'tiene')).toEqual([['equivale', 'conversacion-1/hilo/i']]);
    expect(parejas(dentro, 'texto')).toEqual([['equivale', 'conversacion-1/hilo/texto']]);
    const fuera = llegan('');
    expect(parejas(fuera, 'faltan')).toEqual([]);
    expect(parejas(fuera, 'tiene')).toEqual([]);
  });

  it('cuando alguien se sale de `texto`, lo dice', () => {
    const estado = llegan('abcdefghijk');
    expect(motor.examinar(estado, 'conversacion-1/maquina')?.valor).toBe('ha escrito fuera de `texto`');
    expect(motor.examinar(estado, 'conversacion-1/hilo')?.valor).toBe('ha escrito fuera de `texto`');
    expect(motor.examinar(estado, 'conversacion-1/maquina/texto')?.explicacion).toContain('décima letra');
    expect(motor.examinar(estado, 'conversacion-1/hilo/texto')?.explicacion).toContain('décima letra');
  });

  it('el mensaje vacío se nombra', () => {
    expect(motor.examinar(llegan('01a'), 'conversacion-1/hilo/entregados')?.valor).toBe('uno vacío, «a»');
  });

  it.each([
    'conversacion-2',
    'conversacion-1/pila',
    'conversacion-1/maquina/pila',
    'conversacion-1/hilo/pila',
    'otra',
  ])('no conoce %s', (id) => {
    expect(motor.examinar(llegan('4h'), id)).toBeNull();
  });
});
