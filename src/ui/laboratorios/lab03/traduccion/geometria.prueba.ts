import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { mesaDeTraduccion } from '#dominio/laboratorios/lab03/traduccion/mesa.ts';
import type {
  ConfiguracionDeTraduccion,
  EstadoDeTraduccion,
} from '#dominio/laboratorios/lab03/traduccion/tipos.ts';
import { ajustes } from './ajustes.ts';
import {
  accesosContados,
  laMarcha,
  marcosDibujados,
  nivelesDibujados,
  recordadasPor,
  tiritasDe,
  tlbQueLoSabia,
  trozosDibujados,
} from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

const { motor, escenarios } = mesaDeTraduccion;

function escena(id: string, historia: 0 | 1 = 0): ConfiguracionDeTraduccion {
  const suya = escenarios.find((una) => una.id === id);
  const configuracion = historia === 0 ? suya?.configuracion : suya?.comparar?.configuracion;
  if (configuracion === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return configuracion;
}

/** Un estado por paso, desde el de partida. */
function historia(configuracion: ConfiguracionDeTraduccion): readonly EstadoDeTraduccion[] {
  const estados = [motor.iniciar(configuracion)];
  for (let estado = estados[0]; estado !== undefined;) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
    estados.push(estado);
  }
  return estados;
}

const enElPaso = (configuracion: ConfiguracionDeTraduccion, paso: number): EstadoDeTraduccion => {
  const estado = historia(configuracion).at(paso);
  if (estado === undefined) throw new Error(`no hay paso ${paso}`);
  return estado;
};
const alFinal = (configuracion: ConfiguracionDeTraduccion): EstadoDeTraduccion => enElPaso(configuracion, -1);

const sitios = (estado: EstadoDeTraduccion): readonly string[] =>
  trozosDibujados(estado, laMarcha(estado)).map(({ sitio }) => sitio);
const situaciones = (estado: EstadoDeTraduccion): readonly string[] =>
  nivelesDibujados(estado, laMarcha(estado)).map(({ situacion }) => situacion);

describe('los trozos de la dirección', () => {
  it('se van a su línea según se lee cada tabla, y al final el desplazamiento se junta con el marco', () => {
    const cuatro = escena('cuatro-lecturas-para-una');
    const [T, L, M] = ['tira', 'linea', 'marco'];
    expect([0, 5, 7, 9].map((paso) => sitios(enElPaso(cuatro, paso)))).toEqual([
      [T, T, T, T, T, T],
      [T, L, T, T, T, T],
      [T, L, L, L, T, T],
      [T, L, L, L, L, M],
    ]);
  });
  it('en una página grande también es desplazamiento el índice que no mira nadie', () => {
    const [grande, corriente] = [0, 1].map((cual) => {
      const configuracion = escena('paginas-grandes', cual === 0 ? 0 : 1);
      return historia(configuracion).find(({ hechos }) => hechos.length === 1);
    });
    expect(
      [grande, corriente].map((estado) => (estado === undefined ? [] : sitios(estado).slice(-2))),
    ).toEqual([
      ['marco', 'marco'],
      ['linea', 'marco'],
    ]);
  });
  it('sus agujeros, seguidos, son los bits de la dirección', () => {
    const libre = motor.iniciar(escena('libre'));
    fc.assert(
      fc.property(fc.bigInt(0n, 2n ** 64n - 1n), (direccion) => {
        const { estado } = motor.reducir(libre, { tipo: 'escribir-direccion', direccion });
        const agujeros = trozosDibujados(estado, null).flatMap(({ bits }) => bits.map(Number));
        expect(BigInt(`0b${agujeros.join('')}`)).toBe(direccion);
      }),
    );
  });
});

describe('las tablas', () => {
  it('dicen cuál se ha leído, cuál toca y cuáles quedan', () => {
    const cuatro = historia(escena('cuatro-lecturas-para-una'));
    expect([0, 5, 9].map((paso) => situaciones(cuatro[paso] ?? alFinal(escena('libre'))))).toEqual([
      ['mirada', 'mirada', 'mirada', 'mirada'],
      ['leida', 'toca', 'pendiente', 'pendiente'],
      ['leida', 'leida', 'leida', 'leida'],
    ]);
  });
  it('si acierta la TLB no se abre ninguna, y si se recuerda la última solo se lee esa', () => {
    const [deCadaPagina, deLaMisma] = [escena('la-chuleta', 0), escena('la-chuleta', 1)];
    expect(situaciones(alFinal(deLaMisma))).toEqual(Array(4).fill('ahorrada'));
    expect(tlbQueLoSabia(laMarcha(alFinal(deLaMisma)))).toBe(1);
    expect(situaciones(alFinal(deCadaPagina))).toEqual(['ahorrada', 'ahorrada', 'ahorrada', 'leida']);
    expect(tlbQueLoSabia(laMarcha(alFinal(deCadaPagina)))).toBeNull();
  });
  it('el bit que no deja escribir es uno solo, el de la PD, y es ahí donde se para', () => {
    const sinPermiso = historia(escena('no-tienes-permiso', 0)).find(({ hechos }) =>
      hechos.some(({ fallo }) => fallo !== null),
    );
    if (sinPermiso === undefined) throw new Error('nadie se queda sin permiso');
    const niveles = nivelesDibujados(sinPermiso, laMarcha(sinPermiso));
    const queParan = niveles.flatMap(({ nombre, abierta }) =>
      (abierta?.linea.bits ?? []).filter(({ para }) => para).map(({ corto }) => `${nombre} ${corto}`),
    );
    expect(queParan).toEqual(['PD R/W']);
  });
  it('en Sv39, los ceros de una línea que lleva a otra tabla no cierran el paso', () => {
    const [arriba, , abajo] = nivelesDibujados(alFinal(escena('sv39-de-xv6')), null).map(({ abierta }) =>
      (abierta?.linea.bits ?? []).filter(({ cierra }) => cierra).map(({ corto }) => corto),
    );
    expect([arriba, abajo]).toEqual([[], ['W', 'U']]);
  });
});

describe('lo que recuerda un núcleo', () => {
  it('va de lo último que se ha usado a lo que se olvidará antes', () => {
    const estado = alFinal(escena('la-chuleta', 0));
    expect(tiritasDe(estado, 0, 1).map(({ pagina, marco }) => `${pagina} ${marco}`)).toEqual([
      '405 a05',
      '404 a04',
      '403 a03',
      '402 a02',
    ]);
    expect(recordadasPor(estado, 0).map(({ nombre, marco }) => `${nombre} ${marco}`)).toEqual([
      'PT 1003',
      'PD 1002',
      'PDPT 1001',
    ]);
  });
  it('solo dice de qué proceso es cada una si llevan su número', () => {
    const [con, sin] = [0, 1].map((cual) => {
      const estado = alFinal(escena('cambio-de-contexto-con-y-sin-pcid', cual === 0 ? 0 : 1));
      return new Set(tiritasDe(estado, 0, 1).map(({ de }) => de));
    });
    expect([con, sin]).toEqual([new Set(['A', 'B']), new Set([null])]);
  });
  it('lo que mide una página grande va con la letra, o con el número si no hay letra', () => {
    const conLetra = tiritasDe(alFinal(escena('libre')), 0, 1).map(({ de, pagina }) => [de, pagina]);
    expect(conLetra).toContainEqual(['A 2M', '000']);
    const sola = tiritasDe(alFinal(escena('paginas-grandes', 0)), 0, 1).map(({ de, pagina }) => [de, pagina]);
    expect(sola).toEqual([[null, expect.stringMatching(/ 2M$/u)]]);
  });
});

describe('las cuentas y los marcos', () => {
  const todas = escenarios.flatMap(({ configuracion, comparar }) =>
    comparar === undefined ? [configuracion] : [configuracion, comparar.configuracion],
  );
  it('hay un palito por cada lectura que ha contado el motor', () => {
    for (const estado of todas.flatMap(historia)) {
      const palitos = accesosContados(estado).reduce((suma, { leidas }) => suma + leidas, 0);
      expect(palitos).toBe(estado.cuentas.lecturasDeTablas);
    }
  });
  it('cada marco se dibuja una vez, junto al desplazamiento o con los demás', () => {
    for (const estado of todas.flatMap(historia)) {
      const { elSuyo, demas } = marcosDibujados(estado, laMarcha(estado));
      const dibujados = [...(elSuyo === null ? [] : [elSuyo]), ...demas].map(({ marco }) => String(marco));
      expect(dibujados.toSorted()).toEqual(Object.keys(estado.marcos).toSorted());
    }
  });
});

describe('lo que se mueve', () => {
  it('cada línea lleva a la tabla siguiente el número de su marco', () => {
    const [anterior, estado] = [4, 5].map((paso) => enElPaso(escena('cuatro-lecturas-para-una'), paso));
    if (anterior === undefined || estado === undefined) throw new Error('faltan pasos');
    const accion = motor.siguiente(anterior);
    const { sucesos } = motor.reducir(anterior, accion ?? { tipo: 'paso', nucleo: 0 });
    expect(viajes({ anterior, estado, sucesos })).toEqual([
      { desde: 'tabla-1000/linea-170', hacia: 'tabla-1001', que: '1001', tramo: [0, 0.95] },
    ]);
  });
});

describe('lo que puede hacer el lector', () => {
  it('solo en la escena libre, y todo lo que se le ofrece se puede hacer', () => {
    expect(accionesDelLector(alFinal(escena('cuatro-lecturas-para-una')))).toEqual([]);
    const estado = alFinal(escena('libre'));
    const ofrecidas = accionesDelLector(estado);
    expect(ofrecidas).toHaveLength(5);
    for (const accion of ofrecidas) {
      expect(motor.reducir(estado, accion).sucesos).not.toContainEqual(
        expect.objectContaining({ tipo: 'no-procede' }),
      );
    }
  });
  it('escribir la primera dirección cambia el primer acceso, y si no es un número lo dice', () => {
    const [direccion] = ajustes;
    if (direccion?.clase !== 'texto') throw new Error('el primer ajuste no es la dirección');
    const libre = escena('libre');
    const cambiada = direccion.poner(libre, '0x1234');
    if ('error' in cambiada) throw new Error(cambiada.error);
    expect(direccion.leer(cambiada)).toBe('0x1234');
    expect(direccion.poner(libre, 'hola')).toEqual({
      error: 'Escribe un número en hexadecimal, como 0x555555558010.',
    });
    expect(direccion.poner(libre, direccion.leer(libre))).toBe(libre);
  });
});
