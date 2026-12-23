import { describe, expect, test } from 'vitest';
import type { Final, PiezaViva, Prediccion } from '#dominio/laboratorios/nucleo/motor.ts';
import { enPeligro, iniciar, reducir } from './controlador.ts';
import type { Estado, Suceso } from './controlador.ts';
import registrado, { instrumento } from './instrumento.ts';

const { motor, escenarios, ficha } = instrumento;

function escena(id: string): (typeof escenarios)[number] {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`no hay ninguna escena ${id}`);
  return encontrada;
}

/** La pregunta de una escena que trata de una sola historia. */
function preguntaDe(id: string): Extract<Prediccion<Estado>, { segun: 'esta-historia' }> {
  const { prediccion } = escena(id);
  if (prediccion?.segun !== 'esta-historia') throw new Error(`${id} no pregunta por su historia`);
  return prediccion;
}

function final(id: string): Final<Estado> {
  const { configuracion, horizonte } = escena(id);
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < horizonte; i += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    ({ estado } = motor.reducir(estado, accion));
  }
  return { estado, terminada: motor.siguiente(estado) === null };
}

function pieza(estado: Estado, id: string): PiezaViva {
  const encontrada = motor.examinar(estado, id);
  if (encontrada === null) throw new Error(`no existe ${id}`);
  return encontrada;
}

test('se registra con su ficha', () => {
  expect(registrado.ficha).toBe(ficha);
  expect(ficha.id).toBe('ins-memoria-flash');
  expect(motor.id).toBe(ficha.id);
});

const casos: readonly (readonly [Suceso, string])[] = [
  [{ tipo: 'pide', pagina: 1, valor: 'b2' }, 'El ordenador escribe `b2` en su página 1.'],
  [
    { tipo: 'salva', bloque: 0, paginas: 3 },
    'El controlador copia a su memoria las otras 3 páginas del bloque 0.',
  ],
  [
    { tipo: 'salva', bloque: 0, paginas: 1 },
    'El controlador copia a su memoria la otra página del bloque 0.',
  ],
  [
    { tipo: 'borra', bloque: 2, veces: 1, paginas: [8, 9, 10, 11] },
    'Borra el bloque 2 entero. Es la primera vez.',
  ],
  [
    { tipo: 'borra', bloque: 2, veces: 7, paginas: [8, 9, 10, 11] },
    'Borra el bloque 2 entero. Ya van 7 veces.',
  ],
  [
    { tipo: 'programa', fisica: 8, pagina: 1, valor: 'b2', motivo: 'pedido', bloque: 2, deja: null },
    'Programa `b2` en la página 8 de la flash. Es lo que había pedido el ordenador.',
  ],
  [
    { tipo: 'programa', fisica: 12, pagina: 3, valor: 'd1', motivo: 'copia', bloque: 3, deja: null },
    'Programa `d1` en la página 12 de la flash. Es una copia que nadie ha pedido.',
  ],
  [
    { tipo: 'recoge', bloque: 0, vivas: 1, viejas: 3 },
    'Solo queda un bloque borrado, así que hay que vaciar otro. El 0 tiene 3 páginas viejas y 1 que sirve.',
  ],
  [
    { tipo: 'recoge', bloque: 0, vivas: 0, viejas: 4 },
    'Solo queda un bloque borrado, así que hay que vaciar otro. El 0 tiene 4 páginas viejas y ninguna que sirva.',
  ],
  [
    { tipo: 'recoge', bloque: 0, vivas: 3, viejas: 1 },
    'Solo queda un bloque borrado, así que hay que vaciar otro. El 0 tiene 1 página vieja y 3 que sirven.',
  ],
  [
    { tipo: 'olvida', pagina: 3, deja: { fisica: 3, bloque: 0 } },
    'El sistema avisa de que la página 3 ya no le hace falta. Se marca como vieja.',
  ],
  [
    { tipo: 'olvida', pagina: 3, deja: null },
    'El sistema avisa de que la página 3 ya no le hace falta. No había nada en ella.',
  ],
  [
    { tipo: 'encola', pedido: { tipo: 'escribir', pagina: 7 }, delante: 0 },
    'Pides escribir la página 7. Se hará en el paso siguiente.',
  ],
  [
    { tipo: 'encola', pedido: { tipo: 'olvidar', pagina: 7 }, delante: 2 },
    'Pides olvidar la página 7. Tiene 2 pedidos delante.',
  ],
  [
    { tipo: 'encola', pedido: { tipo: 'olvidar', pagina: 7 }, delante: 1 },
    'Pides olvidar la página 7. Tiene 1 pedido delante.',
  ],
  [{ tipo: 'no-existe', ultima: 7 }, 'El SSD enseña al ordenador las páginas de la 0 a la 7, y ninguna más.'],
  [{ tipo: 'parado' }, 'No hay nada pendiente. Pide que escriba una página.'],
];

test.each(casos)('%o se cuenta así', (suceso, texto) => {
  expect(motor.narrar(suceso).texto).toBe(texto);
});

test('la narración nombra lo que cambia', () => {
  const piezas = (suceso: Suceso): readonly string[] => motor.narrar(suceso).piezas;
  expect(piezas({ tipo: 'pide', pagina: 1, valor: 'b2' })).toEqual([
    'pedidos',
    'memoria',
    'cuentas',
    'mapa/pagina-1',
  ]);
  expect(piezas({ tipo: 'borra', bloque: 2, veces: 1, paginas: [8, 9] })).toEqual([
    'cuentas',
    'bloque-2',
    'pagina-8',
    'pagina-9',
  ]);
  const programa = {
    tipo: 'programa',
    fisica: 8,
    pagina: 1,
    valor: 'b2',
    motivo: 'pedido',
    bloque: 2,
  } as const;
  expect(piezas({ ...programa, deja: null })).toEqual([
    'memoria',
    'cuentas',
    'mapa/pagina-1',
    'pagina-8',
    'bloque-2',
  ]);
  expect(piezas({ ...programa, deja: { fisica: 1, bloque: 0 } }).slice(5)).toEqual(['pagina-1', 'bloque-0']);
  expect(piezas({ tipo: 'salva', bloque: 0, paginas: 3 })).toEqual(['memoria', 'bloque-0']);
  expect(piezas({ tipo: 'recoge', bloque: 3, vivas: 1, viejas: 3 })).toEqual(['bloque-3']);
  expect(piezas({ tipo: 'olvida', pagina: 3, deja: { fisica: 7, bloque: 1 } })).toEqual([
    'pedidos',
    'mapa/pagina-3',
    'pagina-7',
    'bloque-1',
  ]);
  expect(piezas({ tipo: 'encola', pedido: { tipo: 'escribir', pagina: 1 }, delante: 0 })).toEqual([
    'pedidos',
  ]);
  expect(piezas({ tipo: 'parado' })).toEqual(['pedidos']);
  expect(piezas({ tipo: 'no-existe', ultima: 7 })).toEqual(['mapa']);
});

test('cada acción se describe antes de hacerla', () => {
  const estado = iniciar(escena('en-su-sitio').configuracion);
  expect(motor.describir({ tipo: 'avanzar' }, estado)).toBe('Atender el siguiente pedido');
  const aMedias = reducir(estado, { tipo: 'avanzar' }).estado;
  expect(motor.describir({ tipo: 'avanzar' }, aMedias)).toBe('Seguir con el pedido a medias');
  expect(motor.describir({ tipo: 'pedir', pedido: { tipo: 'escribir', pagina: 2 } }, estado)).toBe(
    'Escribir la página 2',
  );
  expect(motor.describir({ tipo: 'pedir', pedido: { tipo: 'olvidar', pagina: 2 } }, estado)).toBe(
    'Avisar de que la página 2 ya no hace falta',
  );
});

describe('las piezas', () => {
  const { estado } = final('por-registro');

  test('son los pedidos, el mapa, la memoria, la cuenta y los cuatro bloques', () => {
    expect(motor.piezas(estado)).toEqual([
      'pedidos',
      'mapa',
      'memoria',
      'cuentas',
      'bloque-0',
      'bloque-1',
      'bloque-2',
      'bloque-3',
    ]);
  });

  test('el mapa dice en qué página de la flash está cada una', () => {
    expect(pieza(estado, 'mapa')).toMatchObject({
      valor: '8 páginas para el ordenador',
      explicacion: 'Dice en qué página de la flash está la última versión de cada página del ordenador.',
      partes: Array.from({ length: 8 }, (_, pagina) => `mapa/pagina-${pagina}`),
    });
    expect(pieza(final('en-su-sitio').estado, 'mapa').explicacion).toContain('no hace falta buscar nada');
    expect(pieza(estado, 'mapa/pagina-0')).toMatchObject({
      padre: 'mapa',
      nombre: 'Página 0 del ordenador',
      valor: 'En la página 10 de la flash',
      relaciones: [expect.objectContaining({ tipo: 'apunta', hacia: 'pagina-10' })],
    });
    const vacio = iniciar({ ...escena('por-registro').configuracion, llenas: 0 });
    expect(pieza(vacio, 'mapa/pagina-0')).toMatchObject({ valor: 'Sin escribir', relaciones: [] });
  });

  test('un bloque dice cuántas veces se ha borrado y qué páginas tiene', () => {
    expect(pieza(estado, 'bloque-0')).toMatchObject({
      nombre: 'Bloque 0',
      valor: '3 sirven, 1 vieja, 0 borradas',
      partes: ['pagina-0', 'pagina-1', 'pagina-2', 'pagina-3'],
      cifras: [expect.objectContaining({ nombre: 'veces que se ha borrado', valor: '0' })],
    });
    expect(pieza(estado, 'bloque-3').valor).toBe('0 sirven, 0 viejas, 4 borradas');
    const casiLibre = iniciar({ ...escena('por-registro').configuracion, llenas: 1 });
    expect(pieza(casiLibre, 'bloque-0').valor).toBe('1 sirve, 0 viejas, 3 borradas');
  });

  test('una página dice de qué versión es', () => {
    expect(pieza(estado, 'pagina-10')).toMatchObject({
      padre: 'bloque-2',
      nombre: 'Página 10 de la flash',
      valor: 'a4',
    });
    expect(pieza(estado, 'pagina-0').valor).toBe('a1, vieja');
    expect(pieza(estado, 'pagina-15').valor).toBe('Borrada');
  });

  test('los pedidos dicen qué toca', () => {
    const alEmpezar = iniciar(escena('con-aviso').configuracion);
    expect(pieza(alEmpezar, 'pedidos')).toMatchObject({
      valor: '12 pendientes',
      explicacion:
        'Lo siguiente es olvidar la 3, que ya no hace falta. El SSD los atiende de uno en uno y en orden.',
      relaciones: [{ tipo: 'alimenta', hacia: 'mapa/pagina-3' }],
    });
    expect(pieza(iniciar(escena('por-registro').configuracion), 'pedidos').explicacion).toContain(
      'Lo siguiente es escribir la página 0.',
    );
    expect(pieza(estado, 'pedidos')).toMatchObject({ valor: 'Nada pendiente', relaciones: [] });
  });

  test('la memoria guarda las copias mientras su bloque está borrado, y dice cuáles se perderían', () => {
    let aMedias = iniciar(escena('en-su-sitio').configuracion);
    expect(pieza(aMedias, 'memoria')).toMatchObject({ valor: 'Vacía', relaciones: [] });
    const historia = [1, 2, 3, 4, 5, 6].map(() => {
      ({ estado: aMedias } = reducir(aMedias, { tipo: 'avanzar' }));
      const { valor, explicacion } = pieza(aMedias, 'memoria');
      return [valor, enPeligro(aMedias).length, explicacion.split('.')[0]];
    });
    expect(historia).toEqual([
      ['a2, b1, c1 y d1', 0, 'Las copias siguen también en la flash hasta que se borre su bloque'],
      ['a2, b1, c1 y d1', 3, 'Su bloque ya está borrado'],
      ['b1, c1 y d1', 3, 'Su bloque ya está borrado'],
      ['c1 y d1', 2, 'Su bloque ya está borrado'],
      ['d1', 1, 'Su bloque ya está borrado'],
      ['Vacía', 0, 'Aquí guarda lo que todavía no ha programado'],
    ]);
  });

  test('por registro, las copias no pasan por la memoria: siguen en el bloque viejo hasta estar hechas', () => {
    let aMedias = iniciar(escena('sin-sitio').configuracion);
    const vistas = new Set<string>();
    for (let paso = 0; paso < 20; paso += 1) {
      ({ estado: aMedias } = reducir(aMedias, { tipo: 'avanzar' }));
      expect(enPeligro(aMedias)).toEqual([]);
      const { valor, explicacion } = pieza(aMedias, 'memoria');
      if (valor !== 'Vacía') vistas.add(explicacion);
    }
    expect([...vistas]).toEqual(['Lo ha pedido el ordenador y todavía no está en la flash.']);
  });

  test('la cuenta compara lo pedido con lo programado', () => {
    expect(pieza(estado, 'cuentas').valor).toBe('Pedidas 3, programadas 3');
    const cifras = pieza(final('en-su-sitio').estado, 'cuentas').cifras?.map(({ nombre, valor }) => [
      nombre,
      valor,
    ]);
    expect(cifras).toEqual([
      ['amplificación de la escritura', '4'],
      ['bloques borrados', '3'],
    ]);
    const { estado: aMedias } = final('sin-sitio');
    const conDecimales = { ...aMedias, cuentas: { pedidas: 3, programadas: 4, borradas: 0 } };
    expect(pieza(conDecimales, 'cuentas').cifras?.[0]?.valor).toBe('1,33');
    const sinPedir = iniciar(escena('por-registro').configuracion);
    expect(pieza(sinPedir, 'cuentas').cifras?.[0]?.valor).toBe('sin escrituras');
  });

  test('lo que no existe no se puede examinar', () => {
    for (const id of ['bloque-4', 'pagina-16', 'mapa/pagina-8', 'pagina-', 'otra']) {
      expect(motor.examinar(estado, id)).toBeNull();
    }
  });
});

describe('las escenas', () => {
  test('terminan todas y sus fotogramas caben', () => {
    for (const { id, fotogramas, horizonte } of escenarios) {
      expect(final(id).terminada, id).toBe(true);
      expect(Math.max(...fotogramas)).toBeLessThanOrEqual(horizonte);
    }
  });

  test.each(['en-su-sitio', 'por-registro', 'sin-sitio', 'con-aviso'])(
    'la pregunta de «%s» tiene una respuesta entre sus opciones',
    (id) => {
      const { opciones, correcta, explicacion } = preguntaDe(id);
      const finales = [final(id)] as const;
      const { estado } = finales[0];
      const elegida = opciones[correcta(finales)];
      expect(elegida).toBe(String(estado.cuentas.programadas));
      expect(explicacion(finales)).toMatch(/\.$/u);
    },
  );

  test('avisar de lo que sobra ahorra copias con los mismos pedidos', () => {
    expect(final('con-aviso').estado.cuentas.pedidas).toBe(final('sin-sitio').estado.cuentas.pedidas);
    expect(final('con-aviso').estado.cuentas.programadas).toBeLessThan(
      final('sin-sitio').estado.cuentas.programadas,
    );
  });

  test('en la escena del desgaste unos bloques se borran mucho y otros nada', () => {
    const { borrados } = final('desgaste').estado;
    expect(Math.min(...borrados)).toBe(0);
    expect(Math.max(...borrados)).toBeGreaterThanOrEqual(3);
  });
});

test('los invariantes notan un estado estropeado', () => {
  const { estado } = final('sin-sitio');
  const seCumplen = (mirado: Estado): boolean => motor.invariantes.every(({ seCumple }) => seCumple(mirado));
  expect(seCumplen(estado)).toBe(true);
  expect(seCumplen({ ...estado, mapa: estado.mapa.map(() => 0) })).toBe(false);
  expect(seCumplen({ ...estado, versiones: estado.versiones.map((n) => n + 1) })).toBe(false);
  expect(seCumplen({ ...estado, cuentas: { ...estado.cuentas, programadas: 0 } })).toBe(false);
  // Una sola página estropeada también cuenta.
  const [primera] = estado.mapa;
  const conSobra = estado.celdas.map((celda, fisica) =>
    celda.clase === 'vieja' && fisica !== primera ? { ...celda, clase: 'viva' as const } : celda,
  );
  expect(seCumplen({ ...estado, celdas: conSobra })).toBe(false);
  expect(seCumplen({ ...estado, versiones: estado.versiones.map((n, i) => (i === 7 ? n + 1 : n)) })).toBe(
    false,
  );
});
