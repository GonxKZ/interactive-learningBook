/** Las escenas de la mesa de la ocupación: por dónde pasan, lo que contestan y lo que explican. */
import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { FINAL, cadenas, hacer, inicio, llano, tesela } from './_pruebas/historia.ts';
import { ESCENAS } from './escenas.ts';
import { motorDeOcupacion as motor } from './motor.ts';
import type { EstadoDeOcupacion } from './motor.ts';

/** Los lanzamientos por los que pasa cada escena si nadie toca nada: kernel, registros, bloques y ciclos. */
const recorrer = (escena: (typeof ESCENAS)[number]): readonly string[] => {
  let estado = motor.iniciar(escena.configuracion);
  for (let paso = 0; paso < escena.horizonte; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
  }
  return estado.hechos.map(({ programa, registros, bloques, ciclos }) =>
    [programa.nombre, programa.tamano, programa.tope ?? 'sin tope', registros, bloques, ciclos].join(' '),
  );
};

it('cada escena hace los lanzamientos que promete', () => {
  expect(Object.fromEntries(ESCENAS.map((escena) => [escena.id, recorrer(escena)]))).toEqual({
    'un-registro-mas': ['cadenas 1 sin tope 40 12 768', 'cadenas 1 sin tope 41 12 768'],
    'cuantos-hacen-falta': [
      'cadenas 1 sin tope 12 1 253',
      'cadenas 1 sin tope 12 2 254',
      'cadenas 1 sin tope 12 4 256',
    ],
    'el-quinto-bloque': ['cadenas 1 sin tope 12 4 256', 'cadenas 1 sin tope 12 5 509'],
    'cuatro-cuentas-a-la-vez': ['cadenas 1 sin tope 12 1 253', 'cadenas 4 sin tope 14 1 64'],
    'menos-warps-y-mas-deprisa': ['tesela 4 40 40 12 27775', 'tesela 12 sin tope 182 12 10302'],
    'cuando-no-caben': ['tesela 6 sin tope 64 12 18497', 'tesela 6 40 40 12 127845'],
    libre: ['tesela 8 sin tope 95 12 13968'],
  });
});

const EXPLICACIONES: Readonly<Record<string, readonly [opcion: string, explicacion: string]>> = {
  'un-registro-mas': [
    'Ocho',
    'Quedan fuera 8. Los registros se dan de ocho en ocho a cada hilo, así que pedir 41 es gastar 48. Cada parte del SM pierde dos warps, y entre las cuatro son ocho. Mira ahora lo que tarda: 768 ciclos con 40 registros y 768 con 41. Los dos bloques que esperan entran en cuanto acaba alguno, y mientras tanto los que hay dentro no dejan ni un ciclo libre.',
  ],
  'cuantos-hacen-falta': [
    'Casi lo mismo',
    'Un bloque acaba en 253 ciclos y cuatro, en 256. El resultado de una cuenta tarda 4 ciclos en poder usarse, y un warp solo no tiene otra cosa que hacer mientras lo espera. Otros tres warps llenan ese hueco sin quitarle nada. Como hay cuatro partes, el SM se llena con 4 × 4 = 16 warps, aunque en él quepan 48.',
  ],
  'el-quinto-bloque': [
    'El doble',
    'Tardan el doble: 509 ciclos en vez de 256. El planificador atiende antes al bloque que entró primero, y los cuatro primeros se bastan para llenar todos los ciclos. El quinto no lanza nada hasta que acaban, y entonces corre solo y pierde tres ciclos de cada cuatro. En la tarjeta pasa lo mismo: con 4 bloques salen 3,75 cuentas por ciclo, con 5 salen 2,51 y con 8 vuelven a ser 3,75.',
  ],
  'cuatro-cuentas-a-la-vez': [
    'Cuatro veces menos',
    'Tarda 4,0 veces menos: 64 ciclos en vez de 253. Mientras llega el resultado de una cadena, el warp lanza la cuenta de otra. Lo que llena el SM son 16 cuentas a la vez, y da igual que las pongan 16 warps con una cada uno o 4 warps con cuatro. Un kernel así necesita cuatro veces menos ocupación para ir igual de deprisa.',
  ],
  'menos-warps-y-mas-deprisa': [
    'Casi tres veces menos',
    'Tarda 2,7 veces menos: 10 302 ciclos en vez de 27 775. El primero lee 8 números para hacer 16 cuentas, y la memoria no da más de sí: por muchos warps que haya, no pasa de 1,00 cuentas por ciclo. El segundo lee 24 para hacer 144, el triple con cada número, y salen 2,68. Los registros que le quitan sitio a otros warps son los que le ahorran leer.',
  ],
  'cuando-no-caben': [
    'Tarda varias veces más',
    'Tarda 6,9 veces más. Los 36 resultados de cada hilo y los números que está leyendo no caben en 40 registros. El compilador deja 15 resultados en la memoria de la tarjeta, y en cada paso los trae, les suma lo que toca y los devuelve. Eso son 30 viajes más por paso, cuando antes había 12. Traer un resultado cuesta lo mismo que leer un número, pero guardarlo cuesta bastante más: tiene que salir del SM, y los 36 están guardando a la vez. Más warps haciendo cola no arreglan nada.',
  ],
};

describe.each(ESCENAS.filter(({ prediccion }) => prediccion !== undefined))('$id', (escena) => {
  it('contesta con lo que ha pasado', () => {
    const [opcion, explicacion] = EXPLICACIONES[escena.id] ?? [];
    const respuesta = responderEscena(motor, escena);
    if (respuesta?.clase !== 'respondida') throw new Error('No se ha podido contestar');
    expect(llano(respuesta.explicacion)).toBe(explicacion);
    expect(escena.prediccion?.opciones[respuesta.opcion]).toBe(opcion);
  });
});

describe('si la historia fuera otra, la respuesta también', () => {
  type Hecho = EstadoDeOcupacion['hechos'][number];
  const [uno] = hacer(inicio(cadenas(1), 1), FINAL).estado.hechos;
  if (uno === undefined) throw new Error('No ha acabado');
  const contesta = (id: string, ...hechos: readonly Partial<Hecho>[]): string | undefined => {
    const prediccion = ESCENAS.find((escena) => escena.id === id)?.prediccion;
    if (prediccion?.segun !== 'esta-historia') return undefined;
    const final: Final<EstadoDeOcupacion> = {
      estado: { ...inicio(cadenas(1), 1), hechos: hechos.map((suyo) => ({ ...uno, ...suyo })) },
      terminada: true,
    };
    return prediccion.opciones[prediccion.correcta([final])];
  };
  const conCiclos = (id: string, uno: Partial<Hecho>, otro: Partial<Hecho>, ...ciclos: readonly number[]) =>
    ciclos.map((suyos) => contesta(id, { ...uno, ciclos: 1000 }, { ...otro, ciclos: suyos }));

  it('según lo que tarde el segundo', () => {
    expect(conCiclos('cuantos-hacen-falta', { bloques: 1 }, { bloques: 4 }, 3001, 3000, 1501, 1500)).toEqual([
      'Cuatro veces más',
      'El doble',
      'El doble',
      'Casi lo mismo',
    ]);
    expect(conCiclos('el-quinto-bloque', { bloques: 4 }, { bloques: 5 }, 1099, 1100, 1599, 1600)).toEqual([
      'Lo mismo',
      'Un 25 % más',
      'Un 25 % más',
      'El doble',
    ]);
    expect(
      conCiclos(
        'cuatro-cuentas-a-la-vez',
        { programa: cadenas(1) },
        { programa: cadenas(4) },
        834,
        833,
        334,
        333,
      ),
    ).toEqual(['Nada: son las mismas cuentas', 'La mitad', 'La mitad', 'Cuatro veces menos']);
    expect(
      conCiclos(
        'menos-warps-y-mas-deprisa',
        { programa: tesela(4, 40) },
        { programa: tesela(12) },
        2001,
        2000,
        701,
        700,
      ),
    ).toEqual([
      'Unas seis veces más',
      'Más o menos lo mismo',
      'Más o menos lo mismo',
      'Casi tres veces menos',
    ]);
    expect(
      conCiclos(
        'cuando-no-caben',
        { programa: tesela(6) },
        { programa: tesela(6, 40) },
        799,
        800,
        1499,
        1500,
      ),
    ).toEqual(['Va la mitad más deprisa', 'Tarda lo mismo', 'Tarda lo mismo', 'Tarda varias veces más']);
  });

  it('sin el lanzamiento por el que pregunta, no contesta', () => {
    expect(() => contesta('cuantos-hacen-falta', { bloques: 1 })).toThrow('no ha acabado en esta historia');
  });
});
