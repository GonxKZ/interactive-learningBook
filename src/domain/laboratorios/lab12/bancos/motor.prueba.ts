import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { Patron } from '../comun/patrones.ts';
import { mesaDeBancos } from './mesa.ts';
import { motorDeBancos } from './motor.ts';
import type { AccionDeBancos, EstadoDeBancos } from './motor.ts';

const iniciar = (patron: Patron): EstadoDeBancos => motorDeBancos.iniciar({ patron, semilla: 1 });
const paso = (valor: number, inicio = 0): EstadoDeBancos => iniciar({ tipo: 'paso', paso: valor, inicio });
const aplicar = (estado: EstadoDeBancos, ...acciones: AccionDeBancos[]): EstadoDeBancos =>
  acciones.reduce((actual, accion) => motorDeBancos.reducir(actual, accion).estado, estado);
const narrar = (estado: EstadoDeBancos, accion: AccionDeBancos): string[] =>
  motorDeBancos.reducir(estado, accion).sucesos.map((suceso) => motorDeBancos.narrar(suceso).texto);
const servir: AccionDeBancos = { tipo: 'servir' };
const examinar = (estado: EstadoDeBancos, id: string) => motorDeBancos.examinar(estado, id);

describe('el motor de los bancos', () => {
  it('empieza con cada carril pidiendo su palabra y nadie servido', () => {
    const estado = paso(3, 1);
    expect(estado.palabras).toEqual(Array.from({ length: 32 }, (_, k) => 1 + 3 * k));
    expect(estado.recibida).toEqual(Array.from({ length: 32 }, () => null));
    expect([estado.servidas, estado.pasadas]).toEqual([0, 0]);
    expect(motorDeBancos.siguiente(estado)).toEqual(servir);
  });

  it('con paso 1 sirve a los 32 carriles en una pasada', () => {
    expect(narrar(paso(1), servir)).toEqual([
      'En la pasada 1, 32 bancos entregan una palabra cada uno y 32 carriles reciben la suya.',
      'La petición queda servida en 1 pasada.',
    ]);
    const final = aplicar(paso(1), servir);
    expect(final.recibida).toEqual(Array.from({ length: 32 }, () => 1));
    expect(motorDeBancos.siguiente(final)).toBeNull();
  });

  it('con paso 32 los carriles hacen cola en el banco 0, uno por pasada', () => {
    expect(narrar(paso(32), servir)).toEqual([
      'En la pasada 1, el banco 0 entrega la palabra 0 al carril 0. Quedan 31 carriles esperando turno.',
    ]);
    const casi = aplicar(paso(32), ...Array.from({ length: 30 }, () => servir));
    expect(narrar(casi, servir)).toEqual([
      'En la pasada 31, el banco 0 entrega la palabra 960 al carril 30. Queda 1 carril esperando turno.',
    ]);
    expect(narrar(aplicar(casi, servir), servir)).toEqual([
      'En la pasada 32, el banco 0 entrega la palabra 992 al carril 31.',
      'La petición queda servida en 32 pasadas. El banco más pedido tenía 32 palabras distintas.',
    ]);
  });

  it('una palabra que piden todos sale una vez y llega a todos a la vez', () => {
    expect(narrar(paso(0, 5), servir)).toEqual([
      'En la pasada 1, el banco 5 entrega la palabra 5 a 32 carriles a la vez.',
      'La petición queda servida en 1 pasada.',
    ]);
  });

  it('sirve todas las pasadas de golpe y luego no queda nada', () => {
    const { estado, sucesos } = motorDeBancos.reducir(paso(4), { tipo: 'servir-todas' });
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['pasada', 'pasada', 'pasada', 'pasada', 'servida']);
    expect([estado.servidas, estado.pasadas]).toEqual([4, 4]);
    const despues = motorDeBancos.reducir(estado, servir);
    expect(despues.estado).toBe(estado);
    expect(despues.sucesos.map((suceso) => motorDeBancos.narrar(suceso).texto)).toEqual([
      'Todos los carriles tienen ya su palabra y no queda nada que servir.',
    ]);
    expect(motorDeBancos.reducir(estado, { tipo: 'servir-todas' }).estado).toBe(estado);
  });

  it('al cambiar de patrón empieza otra petición, pero el reloj sigue contando pasadas', () => {
    const servida = aplicar(paso(2), servir, servir);
    const columna = aplicar(servida, { tipo: 'elegir', patron: { tipo: 'columna', columna: 0, relleno: 1 } });
    expect(columna.palabras).toEqual(Array.from({ length: 32 }, (_, k) => 33 * k));
    expect([columna.servidas, columna.pasadas]).toEqual([0, 2]);
    expect(motorDeBancos.reloj?.momento(aplicar(columna, servir))).toBe(3);
    expect(motorDeBancos.reloj?.describir(1)).toBe('1 pasada');
    expect(motorDeBancos.reloj?.describir(3)).toBe('3 pasadas');
    expect(narrar(servida, { tipo: 'elegir', patron: { tipo: 'columna', columna: 0, relleno: 1 } })).toEqual([
      'Ahora cada carril lee su fila en la columna 0 de una matriz de 32 columnas con 1 de relleno.',
    ]);
  });

  it('cuenta cada patrón con sus palabras', () => {
    const textos = (patron: Patron): string[] => narrar(paso(1), { tipo: 'elegir', patron });
    expect(textos({ tipo: 'paso', paso: 3, inicio: 1 })).toEqual([
      'Ahora el carril k pide la palabra 1 + 3·k.',
    ]);
    expect(textos({ tipo: 'paso', paso: 2, inicio: 0 })).toEqual(['Ahora el carril k pide la palabra 2·k.']);
    expect(textos({ tipo: 'paso', paso: 0, inicio: 7 })).toEqual([
      'Ahora los 32 carriles piden la palabra 7.',
    ]);
    expect(textos({ tipo: 'columna', columna: 3, relleno: 0 })).toEqual([
      'Ahora cada carril lee su fila en la columna 3 de una matriz de 32 columnas sin relleno.',
    ]);
    expect(textos({ tipo: 'columna-barajada', columna: 3 })).toEqual([
      'Ahora cada carril lee su fila en la columna 3 de una matriz que guarda la columna c de la fila f en el sitio c XOR f.',
    ]);
    expect(textos({ tipo: 'bits-al-reves', bits: 10, relleno: 0 })).toEqual([
      'Ahora el carril k lee el dato cuyo índice de 10 bits es k con los bits al revés.',
    ]);
    expect(textos({ tipo: 'bits-al-reves', bits: 8, relleno: 1 })).toEqual([
      'Ahora el carril k lee el dato cuyo índice de 8 bits es k con los bits al revés, con una palabra libre cada 32.',
    ]);
  });

  it('rechaza patrones imposibles sin tocar el estado', () => {
    const estado = paso(1);
    const { estado: igual, sucesos } = motorDeBancos.reducir(estado, {
      tipo: 'elegir',
      patron: { tipo: 'paso', paso: 99, inicio: 0 },
    });
    expect(igual).toBe(estado);
    expect(sucesos.map((suceso) => motorDeBancos.narrar(suceso).texto)).toEqual([
      'El paso tiene que ser un entero entre 0 y 64.',
    ]);
  });

  it('añade o quita columnas de relleno solo si el patrón tiene filas', () => {
    const columna = iniciar({ tipo: 'columna', columna: 0, relleno: 0 });
    const rellena = aplicar(columna, { tipo: 'rellenar', relleno: 1 });
    expect(rellena.origen).toEqual({ tipo: 'columna', columna: 0, relleno: 1 });
    expect(narrar(columna, { tipo: 'rellenar', relleno: 1 })).toEqual([
      'Ahora cada carril lee su fila en la columna 0 de una matriz de 32 columnas con 1 de relleno.',
    ]);
    const bits = aplicar(iniciar({ tipo: 'bits-al-reves', bits: 10, relleno: 0 }), {
      tipo: 'rellenar',
      relleno: 1,
    });
    expect(bits.palabras[1]).toBe(16 * 33);
    expect(narrar(columna, { tipo: 'rellenar', relleno: 9 })).toEqual(['El relleno va de 0 a 4 columnas.']);
    const sinFilas = paso(1);
    expect(motorDeBancos.reducir(sinFilas, { tipo: 'rellenar', relleno: 1 }).estado).toBe(sinFilas);
    expect(narrar(sinFilas, { tipo: 'rellenar', relleno: 1 })).toEqual([
      'Este patrón no tiene filas, así que no hay dónde poner relleno.',
    ]);
  });

  it('deja pintar la palabra de un carril', () => {
    const pintado = aplicar(paso(1), { tipo: 'pintar', carril: 3, palabra: 35 });
    expect(pintado.palabras[3]).toBe(35);
    expect(pintado.origen).toEqual({ tipo: 'a-mano' });
    expect(narrar(paso(1), { tipo: 'pintar', carril: 3, palabra: 35 })).toEqual([
      'El carril 3 pide ahora la palabra 35, que está en el banco 3.',
    ]);
    expect(narrar(paso(1), { tipo: 'pintar', carril: 32, palabra: 0 })).toEqual([
      'Los carriles van del 0 al 31.',
    ]);
    expect(narrar(paso(1), { tipo: 'pintar', carril: 1, palabra: 2048 })).toEqual([
      'La memoria del modelo tiene las palabras 0 a 2047.',
    ]);
    expect(narrar(paso(1), { tipo: 'pintar', carril: 1.5, palabra: 1 })).toEqual([
      'Los carriles van del 0 al 31.',
    ]);
  });

  it('pintar la palabra que un carril ya pide no empieza otra petición', () => {
    const servida = aplicar(paso(1), servir);
    const { estado, sucesos } = motorDeBancos.reducir(servida, { tipo: 'pintar', carril: 3, palabra: 3 });
    expect(estado).toBe(servida);
    expect(sucesos.map((suceso) => motorDeBancos.narrar(suceso))).toEqual([
      { texto: 'El carril 3 ya pide la palabra 3.' },
    ]);
  });

  it('cada narración señala las piezas que cambian, y solo esas', () => {
    const piezas = (estado: EstadoDeBancos, accion: AccionDeBancos) =>
      motorDeBancos.reducir(estado, accion).sucesos.map((suceso) => motorDeBancos.narrar(suceso).piezas);
    expect(piezas(paso(32), servir)).toEqual([['pasada-1', 'banco-0', 'banco-0/palabra-0', 'carril-0']]);
    expect(piezas(paso(1), { tipo: 'pintar', carril: 3, palabra: 35 })).toEqual([
      ['carril-3', 'banco-3/palabra-35'],
    ]);
    expect(piezas(paso(1), { tipo: 'elegir', patron: { tipo: 'paso', paso: 2, inicio: 0 } })[0]).toEqual(
      Array.from({ length: 31 }, (_, k) => `carril-${k + 1}`),
    );
    expect(piezas(aplicar(paso(1), servir), servir)).toEqual([undefined]);
  });

  it('sortea direcciones con la semilla del estado', () => {
    const una = aplicar(paso(1), { tipo: 'sortear' });
    const otra = aplicar(una, { tipo: 'sortear' });
    expect(una.palabras).toEqual(aplicar(paso(1), { tipo: 'sortear' }).palabras);
    expect(otra.palabras).not.toEqual(una.palabras);
    expect(una.origen).toEqual({ tipo: 'azar' });
    expect(narrar(paso(1), { tipo: 'sortear' })).toEqual([
      'Ahora cada carril pide una palabra al azar entre la 0 y la 127.',
    ]);
  });

  it('describe cada acción antes de aplicarla', () => {
    const estado = paso(2);
    expect(motorDeBancos.describir(servir, estado)).toBe('La memoria sirve la pasada 1');
    expect(motorDeBancos.describir(servir, aplicar(estado, servir, servir))).toBe(
      'La memoria ya no tiene nada que servir',
    );
    expect(motorDeBancos.describir({ tipo: 'servir-todas' }, estado)).toBe(
      'La memoria sirve las pasadas que faltan',
    );
    expect(
      motorDeBancos.describir({ tipo: 'elegir', patron: { tipo: 'paso', paso: 3, inicio: 0 } }, estado),
    ).toBe('Los carriles pasan a pedir con paso 3');
    expect(
      motorDeBancos.describir(
        { tipo: 'elegir', patron: { tipo: 'columna', columna: 2, relleno: 1 } },
        estado,
      ),
    ).toBe('Los carriles pasan a leer la columna 2 de una matriz');
    expect(
      motorDeBancos.describir(
        { tipo: 'elegir', patron: { tipo: 'bits-al-reves', bits: 9, relleno: 0 } },
        estado,
      ),
    ).toBe('Los carriles pasan a leer con los bits al revés');
    expect(
      motorDeBancos.describir({ tipo: 'elegir', patron: { tipo: 'columna-barajada', columna: 2 } }, estado),
    ).toBe('Los carriles pasan a leer la columna 2 de una matriz con las filas barajadas');
    expect(motorDeBancos.describir({ tipo: 'rellenar', relleno: 1 }, estado)).toBe(
      'Cada fila pasa a llevar 1 palabra de relleno',
    );
    expect(motorDeBancos.describir({ tipo: 'rellenar', relleno: 2 }, estado)).toBe(
      'Cada fila pasa a llevar 2 palabras de relleno',
    );
    expect(motorDeBancos.describir({ tipo: 'pintar', carril: 4, palabra: 9 }, estado)).toBe(
      'El carril 4 pasa a pedir la palabra 9',
    );
    expect(motorDeBancos.describir({ tipo: 'sortear' }, estado)).toBe(
      'Cada carril pasa a pedir una palabra al azar',
    );
  });

  it('cada carril dice qué palabra pide y a quién espera', () => {
    const estado = paso(2);
    expect(examinar(estado, 'carril-16')).toMatchObject({
      padre: 'warp',
      nombre: 'Carril 16',
      valor: 'Espera la palabra 32 del banco 0',
      relaciones: [
        { tipo: 'necesita', hacia: 'banco-0/palabra-32' },
        { tipo: 'espera', hacia: 'banco-0/palabra-0' },
      ],
    });
    expect(examinar(aplicar(estado, servir), 'carril-16')?.relaciones).toEqual([
      expect.objectContaining({ tipo: 'necesita', hacia: 'banco-0/palabra-32' }),
    ]);
    expect(examinar(aplicar(estado, servir, servir), 'carril-16')).toMatchObject({
      valor: 'Tiene la palabra 32 del banco 0',
      explicacion: 'Ya tiene su palabra: le llegó en la pasada 2.',
    });
    expect(examinar(estado, 'carril-32')).toBeNull();
    expect(examinar(estado, 'carril-x')).toBeNull();
  });

  it('cada banco enseña su cola de palabras y las que compiten por él', () => {
    const estado = aplicar(paso(2), { tipo: 'pintar', carril: 1, palabra: 32 });
    expect(examinar(estado, 'banco-0')).toMatchObject({
      padre: 'memoria-compartida',
      valor: '0 de 2 palabras entregadas',
      partes: ['banco-0/palabra-0', 'banco-0/palabra-32'],
    });
    expect(examinar(estado, 'banco-1')?.valor).toBe('Nadie le pide nada');
    expect(examinar(estado, 'banco-0/palabra-32')).toMatchObject({
      padre: 'banco-0',
      valor: 'Sale en la pasada 2',
      explicacion:
        'La piden 2 carriles, y una sola lectura llega a todos. Ocupa los bytes 128 a 131 de la memoria compartida.',
      relaciones: [
        { tipo: 'alimenta', hacia: 'carril-1' },
        { tipo: 'alimenta', hacia: 'carril-16' },
        { tipo: 'compite', hacia: 'banco-0/palabra-0' },
      ],
    });
    expect(examinar(estado, 'banco-0/palabra-1')).toBeNull();
    expect(examinar(estado, 'banco-1/palabra-0')).toBeNull();
    expect(examinar(estado, 'banco-32')).toBeNull();
    const servida = aplicar(estado, servir);
    expect(examinar(servida, 'banco-0/palabra-0')?.valor).toBe('Entregada en la pasada 1');
    expect(examinar(servida, 'banco-0')?.valor).toBe('1 de 2 palabras entregadas');
  });

  it('las pasadas aparecen cuando se sirven y no antes', () => {
    const estado = paso(4);
    expect(examinar(estado, 'pasadas')?.partes).toEqual([]);
    expect(examinar(estado, 'pasada-1')).toBeNull();
    const dos = aplicar(estado, servir, servir);
    expect(examinar(dos, 'pasadas')?.partes).toEqual(['pasada-1', 'pasada-2']);
    expect(examinar(dos, 'pasada-2')).toMatchObject({ padre: 'pasadas', valor: '8 bancos, 8 carriles' });
    expect(examinar(dos, 'pasada-3')).toBeNull();
  });

  it('la petición solo dice cuántas pasadas ha costado cuando termina', () => {
    const estado = paso(8);
    const cifras = (actual: EstadoDeBancos) =>
      examinar(actual, 'peticion')?.cifras?.map(({ nombre, valor }) => [nombre, valor]);
    expect(cifras(estado)).toEqual([
      ['Pasadas hechas', '0'],
      ['Carriles servidos', '0 de 32'],
    ]);
    expect(cifras(aplicar(estado, { tipo: 'servir-todas' }))).toEqual([
      ['Pasadas hechas', '8'],
      ['Carriles servidos', '32 de 32'],
      ['Ciclos en la RTX 4070', '8'],
    ]);
    expect(cifras(aplicar(paso(1), servir))?.at(-1)).toEqual(['Ciclos en la RTX 4070', '2']);
  });

  it('la petición dice de dónde salen sus direcciones', () => {
    const valor = (estado: EstadoDeBancos) => examinar(estado, 'peticion')?.valor;
    expect(valor(paso(3, 1))).toBe('Paso 3 desde la palabra 1');
    expect(valor(iniciar({ tipo: 'columna', columna: 4, relleno: 1 }))).toBe(
      'Columna 4, 1 columna de relleno',
    );
    expect(valor(iniciar({ tipo: 'columna', columna: 4, relleno: 0 }))).toBe(
      'Columna 4, 0 columnas de relleno',
    );
    expect(valor(iniciar({ tipo: 'columna-barajada', columna: 4 }))).toBe(
      'Columna 4, filas barajadas con XOR',
    );
    expect(valor(iniciar({ tipo: 'bits-al-reves', bits: 9, relleno: 1 }))).toBe(
      'Bits al revés de 9 bits, relleno 1',
    );
    expect(valor(aplicar(paso(1), { tipo: 'sortear' }))).toBe('Al azar');
    expect(valor(aplicar(paso(1), { tipo: 'pintar', carril: 0, palabra: 9 }))).toBe('A mano');
  });

  it('las piezas de primer nivel son siempre las mismas', () => {
    expect(motorDeBancos.piezas(paso(1))).toEqual(['peticion', 'warp', 'memoria-compartida', 'pasadas']);
    expect(examinar(paso(1), 'memoria-compartida')?.partes).toHaveLength(32);
    expect(examinar(paso(1), 'warp')?.partes).toHaveLength(32);
    expect(examinar(paso(1), 'otra')).toBeNull();
  });

  it('cumple sus invariantes también con carriles que comparten palabra', () => {
    let estado = aplicar(
      paso(1),
      { tipo: 'pintar', carril: 5, palabra: 0 },
      { tipo: 'pintar', carril: 6, palabra: 32 },
    );
    for (;;) {
      for (const { nombre, seCumple } of motorDeBancos.invariantes)
        expect([nombre, seCumple(estado)]).toEqual([nombre, true]);
      const accion = motorDeBancos.siguiente(estado);
      if (accion === null) break;
      estado = aplicar(estado, accion);
    }
    expect(estado.recibida[5]).toBe(estado.recibida[0]);
  });
});

describe('las escenas de los bancos', () => {
  const respuesta = (id: string) => {
    const escena = mesaDeBancos.escenarios.find((una) => una.id === id);
    if (escena === undefined) throw new Error(`no hay escena ${id}`);
    const resultado = responderEscena(mesaDeBancos.motor, escena);
    if (resultado?.clase !== 'respondida') throw new Error(`«${id}» no tiene respuesta`);
    return escena.prediccion?.opciones[resultado.opcion];
  };

  it('tiene las escenas del encargo y acaba en la libre', () => {
    expect(mesaDeBancos.escenarios.map(({ id }) => id)).toEqual([
      'cada-uno-a-su-puerta',
      'todos-a-la-misma',
      'una-columna-de-mas',
      'sin-gastar-memoria',
      'el-paso-que-lo-estropea',
      'bits-al-reves',
      'libre',
    ]);
  });

  it('responde cada pregunta con lo que hace el modelo', () => {
    expect(respuesta('cada-uno-a-su-puerta')).toBe('Una');
    expect(respuesta('todos-a-la-misma')).toBe('La del mismo banco con palabras distintas');
    expect(respuesta('una-columna-de-mas')).toBe('Todas menos una');
    expect(respuesta('sin-gastar-memoria')).toBe('Una');
    expect(respuesta('el-paso-que-lo-estropea')).toBe('El paso 2');
    expect(respuesta('bits-al-reves')).toBe('Treinta y dos');
  });
});
