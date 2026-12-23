import { describe, expect, it } from 'vitest';
import { claveDe } from '../../../../application/laboratorio/datos.ts';
import { responder } from '../../nucleo/historias.ts';
import { COMPONENTES } from './componentes.ts';
import { escenas } from './escenas.ts';
import type { Accion } from './estado.ts';
import { motor } from './motor.ts';

const escenaDe = (id: string) => {
  const escena = escenas.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return escena;
};
const responderA = (id: string) => {
  const escena = escenaDe(id);
  const respuesta = responder(motor, escena, { claveDe, maximo: 1000 });
  if (respuesta?.clase !== 'respondida') throw new Error(`«${id}» no se ha podido responder`);
  return { opcion: escena.prediccion?.opciones[respuesta.opcion], explicacion: respuesta.explicacion };
};

describe('lo que sale en cada escena', () => {
  it.each([
    [
      'la-mudanza',
      'Los conjuntos, 4; las tablas, más de 144',
      ['Los conjuntos copian 4 bytes', 'Las tablas, 256'],
    ],
    [
      'consultar-tres-a-la-vez',
      'Copias: poner y quitar veneno mueve cosas en los tres conjuntos',
      [
        'pasa por 22 entidades y hace 44 preguntas para encontrar 15',
        'lee 6 líneas en vez de 18',
        '1,5 KiB en vez de 72 bytes',
        'leen 11 líneas',
      ],
    ],
    [
      'mil-cambios-por-fotograma',
      'Las tablas, y los conjuntos se quedan igual',
      ['copian 1,8 KiB en las dos', 'de 69,8 KiB a 160,5 KiB', '39 veces más', 'ahora son 89'],
    ],
    [
      'cada-una-distinta',
      'El doble',
      ['de 12 a 24', 'Con 2 tablas', 'Con 8, cada tabla tiene 4 filas', 'leen 12 y 12'],
    ],
    [
      'quien-queda-vivo',
      'El que guarda la generación, a nadie; el otro, a la recién nacida',
      ['Es la generación 1, y el apunte dice la 0'],
    ],
    ['la-generacion-da-la-vuelta', 'Dos', ['A la tercera', 'hay 4095, y va por la 3', '68 segundos']],
  ])('%s: %s', (id, opcion, dice) => {
    const respuesta = responderA(id);
    expect(respuesta.opcion).toBe(opcion);
    for (const trozo of dice) expect(respuesta.explicacion).toContain(trozo);
  });

  it('en la mudanza, cada entidad pesaba los 36 bytes que dice la pregunta', () => {
    const { configuracion } = escenaDe('la-mudanza');
    const inicial = motor.iniciar(configuracion);
    const equipajes = motor
      .reducir(inicial, { tipo: 'seguir' })
      .sucesos.flatMap((suceso) => (suceso.tipo === 'mudanza' ? [suceso.equipaje] : []));
    expect(equipajes).toEqual([36]);
  });

  it('van de cambiar una entidad a dejarlas todas al lector', () => {
    expect(escenas.map(({ id }) => id)).toEqual([
      'la-mudanza',
      'consultar-tres-a-la-vez',
      'mil-cambios-por-fotograma',
      'cada-una-distinta',
      'quien-queda-vivo',
      'la-generacion-da-la-vuelta',
      'libre',
    ]);
  });
});

describe('la libre cumple lo que promete', () => {
  it('hay algún cambio en el que las tablas copian menos que los conjuntos, y son pocos', () => {
    const inicial = motor.iniciar(escenaDe('libre').configuracion);
    const cambios = inicial.entidades.lista.flatMap(({ indice }) =>
      COMPONENTES.flatMap((componente): Accion[] => [
        { tipo: 'poner', indice, componente },
        { tipo: 'quitar', indice, componente },
      ]),
    );
    const hechos = cambios
      .map((accion) => motor.reducir(inicial, accion).estado)
      .filter((estado) => estado.cambios === 1);
    const buenos = hechos.filter(({ gasto }) => gasto.tablas.bytes < gasto.dispersos.bytes);
    expect(buenos.length).toBeGreaterThan(0);
    expect(buenos.length).toBeLessThan(hechos.length / 4);
  });
});
