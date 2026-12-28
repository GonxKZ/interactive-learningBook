import { describe, expect, it } from 'vitest';
import { mesaDeReemplazo } from '#dominio/laboratorios/lab03/reemplazo/mesa.ts';
import type {
  ConfiguracionDeReemplazo,
  EstadoDeReemplazo,
  SucesoDeReemplazo,
} from '#dominio/laboratorios/lab03/reemplazo/tipos.ts';
import { ajustes, leerPeticiones } from './ajustes.ts';
import { columnasDe, filasDe, gruposDe, medidasDe, tirasDe, velosDe } from './geometria.ts';
import { accionesDelLector } from './movimiento.ts';

const { motor, escenarios } = mesaDeReemplazo;

function escena(id: string, historia: 0 | 1 = 0): ConfiguracionDeReemplazo {
  const suya = escenarios.find((una) => una.id === id);
  const configuracion = historia === 0 ? suya?.configuracion : suya?.comparar?.configuracion;
  if (configuracion === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return configuracion;
}

interface Momento {
  readonly estado: EstadoDeReemplazo;
  readonly anterior: EstadoDeReemplazo | null;
  readonly sucesos: readonly SucesoDeReemplazo[];
}

function historia(configuracion: ConfiguracionDeReemplazo): readonly Momento[] {
  const momentos: Momento[] = [{ estado: motor.iniciar(configuracion), anterior: null, sucesos: [] }];
  for (let ultimo = momentos[0]; ultimo !== undefined; ultimo = momentos.at(-1)) {
    const accion = motor.siguiente(ultimo.estado);
    if (accion === null) break;
    momentos.push({ ...motor.reducir(ultimo.estado, accion), anterior: ultimo.estado });
  }
  return momentos;
}

function enElPaso(configuracion: ConfiguracionDeReemplazo, paso: number): Momento {
  const momento = historia(configuracion).at(paso);
  if (momento === undefined) throw new Error(`no hay paso ${paso}`);
  return momento;
}

const todas = escenarios.flatMap(({ configuracion, comparar }) =>
  comparar === undefined ? [configuracion] : [configuracion, comparar.configuracion],
);

/** «1: 3, 2: 1, sale 1» */
function medidas({ estado, anterior, sucesos }: Momento): string {
  const columnas = columnasDe(estado);
  const suyas = medidasDe(estado, anterior, sucesos, columnas);
  const pagina = (columna: number): string => String(columnas[columna]?.pagina);
  const dichas = suyas.map(({ columna, cuantas }) => `${pagina(columna)}: ${cuantas ?? 'nunca'}`);
  const sale = suyas.find((una) => una.sale === true);
  return [...dichas, ...(sale === undefined ? [] : [`sale ${pagina(sale.columna)}`])].join(', ');
}

describe('las filas', () => {
  it('hay una por petición, estén hechas o no, y ninguna se repite', () => {
    for (const configuracion of todas) {
      const cuantas = configuracion.programas.reduce((suma, { peticiones }) => suma + peticiones.length, 0);
      for (const { estado } of historia(configuracion)) {
        const filas = filasDe(estado, columnasDe(estado));
        expect(filas).toHaveLength(cuantas);
        expect(new Set(filas.map(({ clave }) => clave)).size).toBe(cuantas);
        expect(filas.filter(({ columna }) => columna === -1)).toEqual([]);
      }
    }
  });
  it('las del proceso que se suspende pasan al final, y las que pide el lector no son de ningún programa', () => {
    const { estado } = enElPaso(escena('libre'), 0);
    const parado = motor.reducir(estado, { tipo: 'suspender', proceso: 'A' }).estado;
    const pedida = motor.reducir(parado, { tipo: 'pedir', proceso: 'B', pagina: 7, escritura: false }).estado;
    const filas = filasDe(pedida, columnasDe(pedida)).map(
      ({ proceso, pagina, como, id }) => `${proceso}${pagina} ${como}${id === null ? ' del lector' : ''}`,
    );
    expect(filas).toEqual([
      'B7 en-curso del lector',
      ...['B1', 'B4', 'B2', 'B1'].map((una) => `${una} pendiente`),
      ...['A1', 'A2', 'A3', 'A1'].map((una) => `${una} falta`),
    ]);
  });
});

describe('las tiras', () => {
  it('en cada fila hay tantas como marcos ocupados, y ninguna se pisa con otra de su página', () => {
    for (const { estado } of todas.flatMap(historia)) {
      const tiras = tirasDe(estado, columnasDe(estado));
      expect(tiras.filter(({ sigue }) => sigue)).toHaveLength(
        estado.marcos.filter((uno) => uno !== null).length,
      );
      const porColumna = Map.groupBy(tiras, ({ columna }) => columna);
      for (const suyas of porColumna.values()) {
        suyas.slice(1).forEach(({ desde }, lugar) => {
          expect(suyas[lugar]?.hasta).toBeLessThan(desde);
        });
      }
    }
  });
  it('va rayada desde la primera vez que se escribe en la página', () => {
    const { estado } = enElPaso(escena('olvidar-las-sucias'), -1);
    const dichas = tirasDe(estado, columnasDe(estado)).map(
      ({ columna, desde, hasta, escritaEn }) => `${columna + 1}: ${desde}-${hasta} ${escritaEn ?? 'limpia'}`,
    );
    expect(dichas).toEqual(['1: 1-3 1', '2: 2-4 limpia', '3: 3-4 limpia', '1: 4-4 limpia']);
  });
});

describe('lo que mide cada política para elegir', () => {
  it('FIFO, cuánto hace que entró cada una', () => {
    expect(medidas(enElPaso(escena('mas-sitio-y-peor', 1), 7))).toBe('1: 6, 2: 5, 3: 4, 4: 3, sale 1');
  });
  it('la óptima, cuánto falta para que se vuelva a pedir', () => {
    expect(medidas(enElPaso(escena('contra-el-que-sabe-el-futuro'), 5))).toBe('1: 1, 2: nunca, 3: 2, sale 2');
  });
  it('LRU, cuánto hace que se usó, y siempre sale la que más', () => {
    for (const momento of historia(escena('falta-un-solo-marco'))) {
      const { estado, anterior, sucesos } = momento;
      const suyas = medidasDe(estado, anterior, sucesos, columnasDe(estado));
      const mayor = Math.max(...suyas.map(({ cuantas }) => cuantas ?? 0));
      expect(suyas.filter(({ sale }) => sale === true).map(({ cuantas }) => cuantas)).toEqual(
        suyas.length === 0 ? [] : [mayor],
      );
    }
  });
  it('mientras se piensa se ven los números, pero no cuál sale', () => {
    expect(medidas(enElPaso(escena('olvidar-las-sucias'), 5))).toBe('1: 2, 2: 1');
    expect(medidas(enElPaso(escena('olvidar-las-sucias'), 6))).toBe('1: 2, 2: 1, sale 1');
    expect(medidas(enElPaso(escena('olvidar-las-sucias'), 7))).toBe('');
  });
  it('el reloj no mide nada: mira un bit detrás de otro', () => {
    expect(
      historia(escena('el-reloj'))
        .map(medidas)
        .filter((dicho) => dicho !== ''),
    ).toEqual([]);
  });
});

describe('el conjunto de trabajo', () => {
  it('tapa las últimas peticiones del proceso, y solo con su política', () => {
    const velos = (configuracion: ConfiguracionDeReemplazo, paso: number) => {
      const { estado } = enElPaso(configuracion, paso);
      const columnas = columnasDe(estado);
      return velosDe(estado, gruposDe(estado, columnas), filasDe(estado, columnas)).map(
        ({ desde, hasta }) => `${desde}-${hasta}`,
      );
    };
    expect([0, 1, 10].map((paso) => velos(escena('conjunto-de-trabajo'), paso))).toEqual([
      [],
      ['1-1'],
      ['8-10'],
    ]);
    expect(velos(escena('mas-sitio-y-peor'), 10)).toEqual([]);
  });
});

describe('lo que puede hacer el lector', () => {
  it('todo lo que se le ofrece se puede hacer', () => {
    for (const { estado } of todas.flatMap(historia)) {
      for (const accion of accionesDelLector(estado)) {
        expect(motor.reducir(estado, accion).sucesos.map(({ tipo }) => tipo)).not.toContain('no-procede');
      }
    }
  });
  it.each([
    ['1, 2w,3', [1, 2, 3]],
    ['  4  5W ', [4, 5]],
    ['', []],
  ])('lee «%s»', (texto, paginas) => {
    const leidas = leerPeticiones(texto);
    if ('error' in leidas) throw new Error(leidas.error);
    expect(leidas.map(({ pagina }) => pagina)).toEqual(paginas);
  });
  it.each([
    ['1, dos', '«dos» no es una página: escribe un número hasta el 99, como 3 o 3w.'],
    ['100', '«100» no es una página: escribe un número hasta el 99, como 3 o 3w.'],
    ['1,2,3,4,5,6,7,8,9', 'Caben 8 páginas distintas, y has escrito 9.'],
    ['1,'.repeat(25), 'Caben 24 peticiones, y has escrito 25.'],
  ])('de «%s» dice qué está mal', (texto, error) => {
    expect(leerPeticiones(texto)).toEqual({ error });
  });
  it('lo que se escribe de un proceso no toca al otro', () => {
    const suya = ajustes.find(({ id }) => id === 'peticiones-b');
    if (suya?.clase !== 'texto') throw new Error('falta la lista de B');
    const cambiada = suya.poner(escena('libre'), '3, 3w');
    if ('error' in cambiada) throw new Error(cambiada.error);
    expect(suya.leer(cambiada)).toBe('3, 3w');
    expect(cambiada.programas[0]).toEqual(escena('libre').programas[0]);
  });
});
