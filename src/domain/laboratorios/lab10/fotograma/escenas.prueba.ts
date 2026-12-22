import { describe, expect, it } from 'vitest';
import { claveDe } from '../../../../application/laboratorio/datos.ts';
import { responder } from '../../nucleo/historias.ts';
import { escenas } from './escenas.ts';
import { planDe } from './estado.ts';
import type { Accion, Estado } from './estado.ts';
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
function acabar(inicial: Estado): Estado {
  let estado = inicial;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

describe('lo que sale en cada escena', () => {
  it.each([
    [
      'que-necesita-cada-pase',
      '«Partículas», ya con la escena iluminada',
      ['«Geometría», «Oclusión ambiental», «Iluminación» y «Partículas»', '6 de los 10 pases'],
    ],
    [
      'dos-en-el-mismo-sitio',
      'Unos 65 MiB',
      ['65,6 MiB, en vez de 87,5 MiB', 'Quien manda es «Iluminación»', 'llega justo a esa cifra'],
    ],
    [
      'el-pase-que-nadie-mira',
      'Menos de la mitad',
      [
        'Se ejecutan 4: «Profundidad», «Geometría», «Ver las normales» y «Enseñar la imagen»',
        'En el primero eran 10',
        'caen 7 pases',
      ],
    ],
    [
      'una-barrera-de-menos',
      'El fotograma acaba antes, y con una parte mal',
      ['Acaba en 6,5 ms en vez de en 7,7 ms', 'escrito el 5 % de las normales'],
    ],
    [
      'el-mismo-trabajo-en-otro-orden',
      'No baja nada',
      ['65,6 MiB en un caso y 65,6 MiB en el otro', '7,7 ms y 8,5 ms'],
    ],
    [
      'lo-que-sobrevive',
      'Se ahorra memoria, y el suavizado mezcla la luz con restos de otra cosa',
      [
        'Baja de 81,5 MiB a 65,6 MiB',
        'en 15,9 MiB de su sitio ya se habían escrito la profundidad y el color de las superficies',
      ],
    ],
  ])('%s: %s', (id, opcion, dice) => {
    const respuesta = responderA(id);
    expect(respuesta.opcion).toBe(opcion);
    for (const trozo of dice) expect(respuesta.explicacion).toContain(trozo);
  });

  it('la invitación de la memoria dice lo que suman de verdad los recursos', () => {
    const { configuracion, invitacion } = escenaDe('dos-en-el-mismo-sitio');
    const { estancias, sueltas } = planDe(motor.iniciar(configuracion));
    expect({ cuantos: estancias.length, mib: sueltas / 16 }).toEqual({ cuantos: 10, mib: 87.5 });
    expect(invitacion).toContain('Los diez recursos de este fotograma suman 87,5 MiB');
  });

  it('van de declarar los pases a dejar el fotograma entero al lector', () => {
    expect(escenas.map(({ id }) => id)).toEqual([
      'que-necesita-cada-pase',
      'dos-en-el-mismo-sitio',
      'el-pase-que-nadie-mira',
      'una-barrera-de-menos',
      'el-mismo-trabajo-en-otro-orden',
      'lo-que-sobrevive',
      'libre',
    ]);
  });
});

describe('la libre cumple lo que promete', () => {
  const inicial = motor.iniciar(escenaDe('libre').configuracion);
  const sinUna = planDe(inicial).barreras.map(({ id }): [string, Estado] => {
    const quitar: Accion = { tipo: 'barrera', barrera: id };
    return [id, acabar(motor.reducir(inicial, quitar).estado)];
  });

  it('unas barreras se pueden quitar sin que se note, y otras no', () => {
    const [bien, mal] = [
      sinUna.filter(([, { averias }]) => averias.length === 0),
      sinUna.filter(([, { averias }]) => averias.length > 0),
    ];
    expect(bien.length).toBeGreaterThan(0);
    expect(mal.length).toBeGreaterThan(0);
  });
});
