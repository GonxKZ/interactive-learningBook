/**
 * Las preguntas de las escenas. La respuesta sale de los finales, así que si se cambian las historias tiene
 * que cambiar la respuesta: aquí se intercambian, se igualan y se estropean para comprobarlo.
 */
import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { ESCENAS } from './escenas.ts';
import { motorDeFallos } from './motor.ts';
import type { ConfiguracionDeFallos } from './tipos.ts';

type Escena = (typeof ESCENAS)[number];

function escena(id: string): Escena {
  const suya = ESCENAS.find((una) => una.id === id);
  if (suya === undefined) throw new Error(`No hay ninguna escena ${id}`);
  return suya;
}

/** El lugar de la opción correcta, contando desde cero, y lo que se explica. */
function contestar(suya: Escena): { readonly opcion: number; readonly explicacion: string } {
  const respuesta = responderEscena(motorDeFallos, suya);
  if (respuesta?.clase !== 'respondida') throw new Error(`«${suya.id}» se queda sin respuesta`);
  return respuesta;
}

/** Las dos historias de una comparación. */
function historias(id: string): readonly [ConfiguracionDeFallos, ConfiguracionDeFallos] {
  const { configuracion, comparar } = escena(id);
  if (comparar === undefined) throw new Error(`«${id}» no compara nada`);
  return [configuracion, comparar.configuracion];
}

/** La opción correcta si las historias que se comparan fueran estas otras. */
function siFueran(id: string, primera: ConfiguracionDeFallos, segunda: ConfiguracionDeFallos): number {
  const suya = escena(id);
  const rotulos = ['Una', 'Otra'] as const;
  return contestar({ ...suya, configuracion: primera, comparar: { rotulos, configuracion: segunda } }).opcion;
}

describe('la respuesta cambia si cambian las historias', () => {
  // Opción correcta con las historias como están, intercambiadas, y con la primera o la segunda repetidas.
  it.each([
    ['cobrar-dos-veces', 1, 0, 2, 0],
    ['nadie-manda', 1, 2, 0, 0],
    ['la-cola-que-no-para-de-crecer', 2, 1, 0, 0],
    ['la-avalancha-de-reintentos', 2, 1, 0, 3],
    ['saltan-los-plomos', 1, 2, 0, 0],
    ['solo-se-hunde-un-compartimento', 1, 2, 3, 0],
  ])('%s', (id, comoEsta, alReves, laPrimera, laSegunda) => {
    const [una, otra] = historias(id);
    expect(contestar(escena(id)).opcion).toBe(comoEsta);
    expect(siFueran(id, otra, una)).toBe(alReves);
    expect(siFueran(id, una, una)).toBe(laPrimera);
    expect(siFueran(id, otra, otra)).toBe(laSegunda);
  });

  it('deshacer-lo-hecho', () => {
    const suya = escena('deshacer-lo-hecho');
    const rechazando = (rechazan: readonly ('pedidos' | 'envios')[]): number =>
      suya.configuracion.modo === 'compra'
        ? contestar({ ...suya, configuracion: { ...suya.configuracion, rechazan } }).opcion
        : -1;
    expect([rechazando(['envios']), rechazando(['pedidos']), rechazando([])]).toEqual([2, 0, 1]);
  });

  it('la-orden-que-llega-tarde', () => {
    const [sinApuntar, apuntando] = historias('la-orden-que-llega-tarde');
    const suya = escena('la-orden-que-llega-tarde');
    expect(contestar({ ...suya, configuracion: sinApuntar }).opcion).toBe(1);
    expect(contestar({ ...suya, configuracion: apuntando }).opcion).toBe(0);
  });

  it('pase-lo-que-pase', () => {
    const suya = escena('pase-lo-que-pase');
    const { configuracion } = suya;
    if (configuracion.modo !== 'compra') throw new Error('no es una compra');
    const sinClaves = { ...configuracion, claves: false };
    expect(contestar(suya).opcion).toBe(0);
    const { opcion, explicacion } = contestar({ ...suya, configuracion: sinClaves });
    expect(opcion).toBeGreaterThan(0);
    expect(explicacion).not.toContain('A medias quedan 0');
  });
});

describe('lo que lee el lector al destapar la respuesta', () => {
  const explicar = (id: string): string => contestar(escena(id)).explicacion;

  it('deshacer-lo-hecho', () => {
    expect(explicar('deshacer-lo-hecho')).toMatchInlineSnapshot(
      `"En la cuenta quedan 2 movimientos: el cobro y la devolución. Ninguna transacción abarca a los cuatro servicios, así que lo que hizo cada uno se vio desde el primer momento y no se puede borrar. Compensar es hacer otra cosa que lo contrarresta. Por eso hay pasos, como mandar un correo, que no se pueden compensar."`,
    );
  });
  it('cobrar-dos-veces', () => {
    expect(explicar('cobrar-dos-veces')).toMatchInlineSnapshot(
      `"Sin la clave hay 2 cobros; con ella, 1. En las dos se pierde el mismo mensaje y se pide lo mismo dos veces. Lo que cambia es que, con la clave, pagos reconoce la compra y repite la respuesta en vez de repetir el cobro. No reintentar tampoco sirve: a veces la que se pierde es la petición, y entonces no se cobraría nunca."`,
    );
  });
  it('la-orden-que-llega-tarde', () => {
    expect(explicar('la-orden-que-llega-tarde')).toMatchInlineSnapshot(
      `"El libro ha seguido todos los órdenes de llegada, y en uno de los 9 finales distintos la compra está anulada y cobrada. Cuando llega la anulación, pagos no tiene nada que anular y contesta que ya está. Después llega la petición, su clave es nueva, y cobra. La protección que falta es otra: apuntar la anulación aunque no hubiera nada que anular."`,
    );
  });
  it('pase-lo-que-pase', () => {
    expect(explicar('pase-lo-que-pase')).toMatchInlineSnapshot(
      `"El libro ha recorrido todas las historias que caben aquí. Por lo que ha hecho y deshecho cada servicio, solo hay 6 maneras de acabar: en una la compra está entera y en 5 no queda nada de ella, según hasta qué paso llegó antes de dar la vuelta. A medias quedan 0. Unas pruebas al azar habrían mirado unas cuantas historias. Con un sistema pequeño se pueden mirar todas, y solo entonces se puede decir «nunca»."`,
    );
  });
  it('nadie-manda', () => {
    expect(explicar('nadie-manda')).toMatchInlineSnapshot(
      `"Con coordinador hacen falta 8, porque cada orden tiene su respuesta; sin él, 4. A cambio, el coordinador puede decir en cualquier momento por dónde va la compra. Sin él, esa información está repartida entre los cuatro servicios y nadie la tiene entera."`,
    );
  });
  it('la-cola-que-no-para-de-crecer', () => {
    expect(explicar('la-cola-que-no-para-de-crecer')).toMatchInlineSnapshot(
      `"La que rechaza atiende a 46 de 60; la que no, a 28. Cuando la cola es tan larga que esperar cuesta más de 200 ms, pagos trabaja sin parar en compras que ya no espera nadie: el 53 % de su trabajo se tira. Decir que no a tiempo deja sitio para atender bien a los demás."`,
    );
  });
  it('la-avalancha-de-reintentos', () => {
    expect(explicar('la-avalancha-de-reintentos')).toMatchInlineSnapshot(
      `"La que reintenta en el acto deja sin respuesta a 14 de 36; la que espera, a 0. Cada plazo que vence mete otra copia en la cola, la cola retrasa a las demás y vencen más plazos. Pagos está sano y trabaja sin parar, pero el 69 % de lo que hace es para copias que ya no espera nadie. Como aquí no guarda la clave de cada compra, cada copia que acaba es otro cobro: 72 para 36 compras, y 44 en la que espera. La avería duró 300 ms; lo que sigue lo mantienen los propios reintentos."`,
    );
  });
  it('saltan-los-plomos', () => {
    expect(explicar('saltan-los-plomos')).toMatchInlineSnapshot(
      `"Sin él se cobran 30 compras; con él, 15. El cortacircuitos no salva compras: renuncia a ellas en el acto. Lo que salva es todo lo demás. Una consulta tarda 10 ms, y la que peor lo pasa espera 480 ms sin él y 10 ms con él, porque, en cuanto salta, los hilos dejan de quedarse esperando a un servicio que no va a contestar."`,
    );
  });
  it('solo-se-hunde-un-compartimento', () => {
    expect(explicar('solo-se-hunde-un-compartimento')).toMatchInlineSnapshot(
      `"Con los hilos para todo, una consulta llega a tardar 580 ms: las compras los tienen todos cogidos. Separados, ninguna pasa de 10 ms. Y hay otra sorpresa: con la mitad de hilos tienen respuesta 20 compras en vez de 8. Tres hilos solo dejan que haya tres compras en pagos a la vez, así que ninguna gasta el plazo haciendo cola allí. Eso no quiere decir que con los hilos para todo se cobre menos: pagos hace 20 cobros en una tienda y 20 en la otra, y a 12 clientes de la primera les cobra cuando ya les han dicho que no."`,
    );
  });
});
