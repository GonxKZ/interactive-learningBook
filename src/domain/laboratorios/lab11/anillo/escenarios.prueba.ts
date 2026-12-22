import { describe, expect, it } from 'vitest';
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import {
  desviacionDeFotosEsperada,
  desviacionEsperada,
  escenariosDeAnillo,
  tramoMasAnchoEsperado,
} from './escenarios.ts';
import type { ConfiguracionDeAnillo, EstadoDeAnillo } from './estado.ts';
import { motorDeAnillo } from './motor.ts';
import type { AccionDeAnillo } from './motor.ts';
import type { IdServidor } from './reparto.ts';

type Escena = Escenario<ConfiguracionDeAnillo, EstadoDeAnillo, AccionDeAnillo>;

function escena(id: string): Escena {
  const encontrada = escenariosDeAnillo.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
}

const limites = { claveDe: (estado: EstadoDeAnillo) => JSON.stringify(estado), maximo: 100 };

/** Lo que se le contesta al lector: la opción, contando desde cero, y la explicación. */
function respuesta(id: string): { readonly opcion: number; readonly explicacion: string } {
  const dada = responder(motorDeAnillo, escena(id), limites);
  if (dada?.clase !== 'respondida') throw new Error(`«${id}» se queda sin respuesta`);
  return dada;
}

/** Cómo acaba una configuración si nadie interviene. */
function finalDe(configuracion: ConfiguracionDeAnillo): Final<EstadoDeAnillo> {
  let estado = motorDeAnillo.iniciar(configuracion);
  for (
    let accion = motorDeAnillo.siguiente(estado);
    accion !== null;
    accion = motorDeAnillo.siguiente(estado)
  ) {
    ({ estado } = motorDeAnillo.reducir(estado, accion));
  }
  return { estado, terminada: true };
}

const conEstado = (
  final: Final<EstadoDeAnillo>,
  cambios: Partial<EstadoDeAnillo>,
): Final<EstadoDeAnillo> => ({ ...final, estado: { ...final.estado, ...cambios } });

/** Qué se contestaría si la escena hubiera acabado de otro modo. */
function siAcabara(
  id: string,
  primera: Final<EstadoDeAnillo>,
  segunda: Final<EstadoDeAnillo> = primera,
): { readonly opcion: number; readonly explicacion: string } {
  const { prediccion } = escena(id);
  if (prediccion?.segun === 'esta-historia') {
    return { opcion: prediccion.correcta([primera]), explicacion: prediccion.explicacion([primera]) };
  }
  if (prediccion?.segun === 'las-dos-historias') {
    return {
      opcion: prediccion.correcta([primera, segunda]),
      explicacion: prediccion.explicacion([primera, segunda]),
    };
  }
  throw new Error(`«${id}» no pregunta por una historia ni por dos`);
}

const suFinal = (id: string): Final<EstadoDeAnillo> => finalDe(escena(id).configuracion);

function elOtroFinal(id: string): Final<EstadoDeAnillo> {
  const { comparar } = escena(id);
  if (comparar === undefined) throw new Error(`«${id}» no compara nada`);
  return finalDe(comparar.configuracion);
}

const todosFuera = (final: Final<EstadoDeAnillo>): Final<EstadoDeAnillo> =>
  conEstado(final, {
    servidores: final.estado.servidores.map((uno) => ({ ...uno, situacion: 'caido', colocados: 0 })),
  });

const todasEn = (final: Final<EstadoDeAnillo>, quien: IdServidor | null): Final<EstadoDeAnillo> =>
  conEstado(final, { guarda: final.estado.guarda.map(() => [quien]) });

describe('uno-mas-y-se-mudan-todas', () => {
  it('contesta que se mudan cuatro de cada cinco y da la cuenta', () => {
    const { opcion, explicacion } = respuesta('uno-mas-y-se-mudan-todas');
    expect(opcion).toBe(2);
    expect(explicacion).toContain('Han viajado 165 fotos, y 120 de ellas entre servidores que ya estaban');
  });

  it.each([
    [41, 0],
    [69, 0],
    [71, 1],
    [100, 1],
    [129, 1],
    [131, 2],
    [200, 2],
  ])('con %i viajes contestaría la opción %i', (copiadas, opcion) => {
    const final = conEstado(suFinal('uno-mas-y-se-mudan-todas'), { copiadas });
    expect(siAcabara('uno-mas-y-se-mudan-todas', final).opcion).toBe(opcion);
  });

  it('a la misma distancia de dos opciones se queda con la primera', () => {
    const final = conEstado(suFinal('uno-mas-y-se-mudan-todas'), { copiadas: 70 });
    expect(siAcabara('uno-mas-y-se-mudan-todas', final).opcion).toBe(0);
  });
});

describe('uno-mas-y-se-mudan-pocas', () => {
  const id = 'uno-mas-y-se-mudan-pocas';

  it('contesta que solo el resto cruza fotos entre los que ya estaban', () => {
    const { opcion, explicacion } = respuesta(id);
    expect(opcion).toBe(1);
    expect(explicacion).toContain('Con el círculo viajan 41 fotos y todas van a Zamora.');
    expect(explicacion).toContain('Con el resto viajan 165, y 120 se cruzan entre servidores');
  });

  it('distingue las otras dos respuestas', () => {
    const [circulo, resto] = [suFinal(id), elOtroFinal(id)];
    expect(siAcabara(id, resto, resto).opcion).toBe(0);
    expect(siAcabara(id, resto, resto).explicacion).toContain('120 van a servidores que ya estaban');
    expect(siAcabara(id, circulo, circulo).opcion).toBe(2);
  });

  it('las dos historias mueven las mismas fotos a la misma máquina nueva', () => {
    for (const { estado } of [suFinal(id), elOtroFinal(id)]) {
      expect(estado.servidores.map((uno) => uno.id)).toEqual(['cadiz', 'lugo', 'soria', 'teruel', 'zamora']);
      expect(estado.mudanza).toBeNull();
    }
  });
});

describe('mal-repartido y cien-puntos-por-servidor', () => {
  it('con un punto, el más cargado guarda el doble', () => {
    const { opcion, explicacion } = respuesta('mal-repartido');
    expect(opcion).toBe(1);
    expect(explicacion).toContain('Cádiz acaba con 82, 2,05 veces lo que le tocaría');
    expect(explicacion).toContain('5 puntos sueltos');
    expect(explicacion).toContain('mide 2,28 veces lo justo');
  });

  it('con cien puntos se pasa poco, y compara con lo de antes', () => {
    const { opcion, explicacion } = respuesta('cien-puntos-por-servidor');
    expect(opcion).toBe(1);
    expect(explicacion).toContain('El más cargado guarda 42 fotos, 1,05 veces lo que le tocaría');
    expect(explicacion).toContain('Con un punto eran 82, 2,05 veces');
    expect(explicacion).toContain(
      'el trozo de círculo de cada uno se desvíe un 9\u00a0%, y con uno solo, un 82\u00a0%',
    );
    expect(explicacion).toContain(
      'Con solo 200 fotos hay que sumar la suerte de dónde cae cada una, y lo normal es que se desvíen un 17\u00a0%, así que aquí ha salido mejor de lo normal.',
    );
    const id = 'cien-puntos-por-servidor';
    expect(siAcabara(id, elOtroFinal(id), elOtroFinal(id)).explicacion).toMatch(
      /se desvíen un 17\u00a0%\.$/u,
    );
  });

  it('contesta otra cosa si el reparto sale justo, o igual o peor que con un punto', () => {
    const id = 'cien-puntos-por-servidor';
    const [cien, uno] = [suFinal(id), elOtroFinal(id)];
    const deUnoEnUno = cien.estado.servidores.map((servidor) => servidor.id);
    const justo = conEstado(cien, {
      servidores: cien.estado.servidores.map((servidor) => ({ ...servidor, colocados: 1, puntos: 1 })),
      guarda: cien.estado.guarda.map((_, foto) => [deUnoEnUno[foto % deUnoEnUno.length] ?? null]),
    });
    expect(siAcabara(id, justo, uno).opcion).toBe(0);
    expect(siAcabara(id, uno, uno).opcion).toBe(2);
    expect(siAcabara(id, uno, cien).opcion).toBe(2);
    expect(siAcabara('mal-repartido', cien).opcion).toBe(0);
    expect(siAcabara('mal-repartido', todasEn(uno, 'cadiz')).opcion).toBe(2);
  });

  it('si no queda nadie en pie, lo dice', () => {
    const vacio = todosFuera(suFinal('mal-repartido'));
    const lleno = suFinal('mal-repartido');
    expect(siAcabara('mal-repartido', vacio)).toEqual({
      opcion: 0,
      explicacion: 'No queda ningún servidor en pie.',
    });
    for (const id of ['cien-puntos-por-servidor', 'se-va-uno-y-lo-paga-otro']) {
      expect(siAcabara(id, vacio, lleno).explicacion).toBe('No queda ningún servidor en pie.');
      expect(siAcabara(id, lleno, vacio).explicacion).toBe('No queda ningún servidor en pie.');
    }
    expect(siAcabara('cien-puntos-por-servidor', vacio, lleno).opcion).toBe(2);
    expect(siAcabara('cien-puntos-por-servidor', lleno, vacio).opcion).toBe(2);
  });
});

describe('se-va-uno-y-lo-paga-otro', () => {
  const id = 'se-va-uno-y-lo-paga-otro';

  it('con un punto lo paga un vecino, y con cien, entre todos', () => {
    const { opcion, explicacion } = respuesta(id);
    expect(opcion).toBe(1);
    expect(explicacion).toContain('es de Lugo: acaba con 137 de las 200 fotos, 2,74 veces');
    expect(explicacion).toContain('el siguiente sería Lugo');
    expect(explicacion).toContain('el que más guarda se queda en 56');
  });

  it('distingue las otras dos respuestas', () => {
    const [uno, cien] = [suFinal(id), elOtroFinal(id)];
    expect(siAcabara(id, cien, cien).opcion).toBe(0);
    expect(siAcabara(id, uno, todasEn(cien, 'lugo')).opcion).toBe(2);
  });
});

describe('tres-copias y dos-copias-una-maquina', () => {
  it('solo se pierden fotos con una copia', () => {
    const { opcion, explicacion } = respuesta('tres-copias');
    expect(opcion).toBe(1);
    expect(explicacion).toContain('Con una copia se pierden 41 fotos.');
    expect(explicacion).toContain('Con tres copias no se pierde ninguna: los que quedan rehacen 142 copias');
  });

  it('dos copias en la misma máquina no protegen', () => {
    const { opcion, explicacion } = respuesta('dos-copias-una-maquina');
    expect(opcion).toBe(1);
    expect(explicacion).toContain('sin mirar, se pierden 24 fotos: los dos puntos eran de Lugo');
    expect(explicacion).toContain('Saltándose los repetidos no se pierde ninguna.');
  });

  it('distingue las otras respuestas', () => {
    const [tres, una] = [suFinal('tres-copias'), elOtroFinal('tres-copias')];
    expect(siAcabara('tres-copias', una, una).opcion).toBe(0);
    expect(siAcabara('tres-copias', tres, tres).opcion).toBe(2);
    expect(siAcabara('dos-copias-una-maquina', tres, tres).opcion).toBe(0);
    expect(siAcabara('dos-copias-una-maquina', una, una).opcion).toBe(2);
  });

  it('una sola foto perdida se cuenta en singular', () => {
    const tres = suFinal('tres-copias');
    const [, ...resto] = tres.estado.guarda;
    const conUnaPerdida = conEstado(tres, { guarda: [[null, null, null], ...resto] });
    expect(siAcabara('tres-copias', tres, conUnaPerdida).explicacion).toContain('se pierde 1 foto.');
  });
});

describe('el-doble-de-disco', () => {
  const id = 'el-doble-de-disco';

  it('con el doble de puntos se lleva dos de cada cinco', () => {
    const { opcion, explicacion } = respuesta(id);
    expect(opcion).toBe(1);
    expect(explicacion).toContain('Zamora guarda 79 de las 200 fotos, y le tocarían 80');
    expect(explicacion).toContain('hay 400 puntos y suyos son 160');
  });

  it('contestaría otra cosa con la cuarta parte o con la mitad', () => {
    const final = suFinal(id);
    const conUnaDeCada = (cada: number) =>
      conEstado(final, {
        guarda: final.estado.guarda.map((_, foto) => [foto % cada === 0 ? 'zamora' : 'lugo']),
      });
    expect(siAcabara(id, conUnaDeCada(4)).opcion).toBe(0);
    expect(siAcabara(id, conUnaDeCada(2)).opcion).toBe(2);
  });

  it('si Zamora no hubiera entrado, no tendría puntos', () => {
    const final = suFinal(id);
    const sinZamora = conEstado(final, {
      servidores: final.estado.servidores.filter((servidor) => servidor.id !== 'zamora'),
    });
    expect(siAcabara(id, sinZamora).explicacion).toContain('hay 240 puntos y suyos son 0');
  });
});

describe('se-va-y-vuelve', () => {
  const id = 'se-va-y-vuelve';

  it('recupera las mismas fotos', () => {
    const { opcion, explicacion } = respuesta(id);
    expect(opcion).toBe(0);
    expect(explicacion).toContain('Las 200 fotos acaban en el servidor donde empezaron.');
  });

  it('contestaría otra cosa si le tocaran otras o ninguna', () => {
    const final = suFinal(id);
    const giradas = conEstado(final, {
      guarda: final.estado.guarda.map((_, foto, todas) => todas[(foto + 1) % todas.length] ?? [null]),
    });
    expect(siAcabara(id, giradas).opcion).toBe(1);
    expect(siAcabara(id, giradas).explicacion).toMatch(/^\d+ de las 200 fotos acaban en el servidor/u);
    expect(siAcabara(id, todasEn(final, 'lugo')).opcion).toBe(2);
  });
});

describe('las dos cuentas de la teoría', () => {
  it('el tramo más ancho mide de media 1 + 1/2 + … + 1/n veces lo justo', () => {
    expect(tramoMasAnchoEsperado(1)).toBe(1);
    expect(tramoMasAnchoEsperado(2)).toBe(1.5);
    expect(tramoMasAnchoEsperado(4)).toBeCloseTo(25 / 12, 12);
  });

  it('la desviación baja como la raíz del número de puntos', () => {
    expect(desviacionEsperada(1, 7)).toBe(0);
    expect(desviacionEsperada(5, 1)).toBeCloseTo(Math.sqrt(4 / 6), 12);
    expect(desviacionEsperada(5, 100)).toBeCloseTo(Math.sqrt(4 / 501), 12);
  });

  it('con pocas fotos pesa más la suerte de cada una que el círculo', () => {
    expect(desviacionDeFotosEsperada(5, 100, 200)).toBeCloseTo(
      Math.sqrt((4 / 501) * (199 / 200) + 4 / 200),
      12,
    );
    expect(desviacionDeFotosEsperada(5, 100, 1e12)).toBeCloseTo(desviacionEsperada(5, 100), 6);
  });
});
