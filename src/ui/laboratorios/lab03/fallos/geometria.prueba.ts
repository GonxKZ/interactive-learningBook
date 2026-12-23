import { describe, expect, it } from 'vitest';
import { mesaDeFallos } from '#dominio/laboratorios/lab03/fallos/mesa.ts';
import type {
  ConfiguracionDeFallos,
  EstadoDeFallos,
  SucesoDeFallos,
} from '#dominio/laboratorios/lab03/fallos/tipos.ts';
import { ajustes } from './ajustes.ts';
import {
  celdasDeRam,
  hojasDibujadas,
  laDeNadie,
  loQueCabe,
  loQueOcupa,
  marcosDibujados,
  paginasDibujadas,
  tresCuentas,
} from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

const { motor, escenarios } = mesaDeFallos;

function escena(id: string, historia: 0 | 1 = 0): ConfiguracionDeFallos {
  const suya = escenarios.find((una) => una.id === id);
  const configuracion = historia === 0 ? suya?.configuracion : suya?.comparar?.configuracion;
  if (configuracion === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return configuracion;
}

interface Momento {
  readonly estado: EstadoDeFallos;
  readonly anterior: EstadoDeFallos | null;
  readonly sucesos: readonly SucesoDeFallos[];
}

function historia(configuracion: ConfiguracionDeFallos): readonly Momento[] {
  const momentos: Momento[] = [{ estado: motor.iniciar(configuracion), anterior: null, sucesos: [] }];
  for (let ultimo = momentos[0]; ultimo !== undefined; ultimo = momentos.at(-1)) {
    const accion = motor.siguiente(ultimo.estado);
    if (accion === null) break;
    momentos.push({ ...motor.reducir(ultimo.estado, accion), anterior: ultimo.estado });
  }
  return momentos;
}

const enElPaso = (configuracion: ConfiguracionDeFallos, paso: number): EstadoDeFallos => {
  const momento = historia(configuracion).at(paso);
  if (momento === undefined) throw new Error(`no hay paso ${paso}`);
  return momento.estado;
};

const todas = escenarios.flatMap(({ configuracion, comparar }) =>
  comparar === undefined ? [configuracion] : [configuracion, comparar.configuracion],
);

/** Las ventanas de la primera región de un proceso: el marco que se ve, «0» si es la de ceros y «·» si no hay nada. */
function ventanas(estado: EstadoDeFallos, proceso: string): string {
  const suyo = estado.procesos.find(({ nombre }) => nombre === proceso);
  const [region] = suyo?.regiones ?? [];
  if (suyo === undefined || region === undefined) return '';
  return paginasDibujadas(suyo, region, estado.enCurso)
    .map(({ como, marco }) => (como === 'nada' ? '·' : como === 'ceros' ? '0' : `${marco}${como.charAt(0)}`))
    .join(' ');
}

describe('las hojas de los procesos', () => {
  it('después de `fork` las dos enseñan los mismos marcos, y en ninguna se puede escribir', () => {
    const estado = enElPaso(escena('fork-sin-copiar'), -3);
    expect(ventanas(estado, 'A')).toBe('0l 1l 2l ·');
    expect(ventanas(estado, 'B')).toBe(ventanas(estado, 'A'));
    const final = enElPaso(escena('fork-sin-copiar'), -1);
    expect(ventanas(final, 'B')).toBe('3e 1l 2l ·');
    expect(ventanas(final, 'A')).toBe('0e 1l 2l ·');
  });

  it('leer donde no hay nada enseña la página de ceros', () => {
    expect(ventanas(enElPaso(escena('el-cero-compartido'), -2), 'A')).toBe('0 0 0 0');
    expect(ventanas(enElPaso(escena('el-cero-compartido'), -1), 'A')).toBe('0 0 0 0e');
  });

  it('dejan desde el principio el sitio de todo lo que llegará a haber', () => {
    for (const configuracion of todas) {
      const [primera, ...demas] = historia(configuracion).map(({ estado }) => ({
        hojas: hojasDibujadas(estado).map(({ proceso, regiones }) => [
          proceso,
          regiones.map(({ nombre, paginas }) => [nombre, paginas]),
        ]),
        cabe: loQueCabe(estado),
        celdas: celdasDeRam(estado),
      }));
      for (const otra of demas) expect(otra).toEqual(primera);
    }
  });

  it('una región que ya no está deja su hueco', () => {
    const final = hojasDibujadas(enElPaso(escena('sobrecompromiso'), -1));
    expect(final.map(({ proceso, suyo }) => [proceso, suyo?.senal])).toEqual([
      ['A', 'SIGKILL'],
      ['B', null],
    ]);
    expect(final[0]?.regiones).toMatchObject([{ nombre: 'datos', paginas: 5, suya: null }]);
  });

  it('lo que añade el lector también cabe', () => {
    const estado = enElPaso(escena('la-primera-vez'), -1);
    const conHijo = motor.reducir(estado, {
      tipo: 'mandar',
      orden: { tipo: 'fork', proceso: 'A', hijo: 'B' },
    }).estado;
    expect(hojasDibujadas(conHijo).map(({ proceso }) => proceso)).toEqual(['A', 'B']);
  });

  it('las piezas que se dibujan son las que da el motor', () => {
    for (const { estado } of todas.flatMap(historia)) {
      for (const { proceso, suyo, regiones } of hojasDibujadas(estado)) {
        const id = `proceso-${proceso.toLowerCase()}`;
        const vivas = regiones.flatMap(({ suya }) => (suya === null ? [] : [suya]));
        expect(vivas.map(({ nombre }) => `${id}/${nombre}`)).toEqual(
          motor.examinar(estado, id)?.partes ?? [],
        );
        if (suyo === null) continue;
        for (const region of vivas) {
          const suyas = paginasDibujadas(suyo, region, estado.enCurso);
          expect(suyas.map(({ indice }) => `${id}/${region.nombre}/pagina-${indice}`)).toEqual(
            motor.examinar(estado, `${id}/${region.nombre}`)?.partes,
          );
        }
      }
    }
  });
});

describe('la dirección de nadie', () => {
  it('se ve mientras se atiende y cuando ya ha terminado el proceso', () => {
    const momentos = historia(escena('escribir-donde-no-hay-nada')).map(({ estado }) =>
      laDeNadie(estado, 'A'),
    );
    const fuera = 0x7_f3a0_0004;
    expect(momentos.filter((una) => una !== null)).toEqual([fuera, fuera]);
    expect(momentos.at(-1)).toBe(fuera);
    expect(laDeNadie(enElPaso(escena('fallo-mayor'), -1), 'B')).toBeNull();
    expect(laDeNadie(enElPaso(escena('fallo-mayor'), -1), 'Z')).toBeNull();
  });
});

describe('la memoria', () => {
  it('cada marco dice quién lo usa y si es de un archivo', () => {
    const final = marcosDibujados(enElPaso(escena('archivo-proyectado-compartido-y-privado'), -1));
    expect(
      final.slice(0, 3).map(({ contenido, de, deArchivo, sucio }) => [contenido, de, deArchivo, sucio]),
    ).toEqual([
      ['pan', ['A'], true, true],
      ['vino', ['B'], false, false],
      [null, [], false, false],
    ]);
  });

  it('se señala el que se ha conseguido para el fallo', () => {
    const esperan = historia(escena('la-primera-vez')).map(({ estado }) =>
      marcosDibujados(estado).flatMap(({ espera, marco }) => (espera ? [marco] : [])),
    );
    expect(new Set(esperan.flat())).toEqual(new Set([0, 1]));
    expect(esperan.at(-1)).toEqual([]);
  });
});

describe('las cuentas', () => {
  it('reservar solo sube la primera, prometer la segunda y usar la tercera', () => {
    const cuentas = historia(escena('reservar-no-es-tener')).map(({ estado }) =>
      Object.values(tresCuentas(estado)),
    );
    expect(cuentas).toEqual([
      [0, 0, 0],
      [6, 0, 0],
      [16, 10, 0],
      [16, 10, 1],
      [16, 10, 2],
      [16, 10, 3],
    ]);
  });

  it('lo que paga un proceso solo se dice si no es todo lo que tiene', () => {
    const cuatro = escena('rss-frente-a-pss');
    expect(loQueOcupa(enElPaso(cuatro, 5), 'A')).toEqual({ pedidas: 4, tiene: 4, paga: null });
    expect(loQueOcupa(enElPaso(cuatro, 6), 'A')).toEqual({ pedidas: 4, tiene: 4, paga: 2 });
    const suma = ['A', 'B', 'C'].reduce(
      (total, nombre) => total + (loQueOcupa(enElPaso(cuatro, -1), nombre).paga ?? 0),
      0,
    );
    expect(suma).toBeCloseTo(5);
  });
});

describe('lo que se mueve', () => {
  it('cada viaje sale de algo que estaba y llega a algo que está', () => {
    let cuantos = 0;
    for (const { estado, anterior, sucesos } of todas.flatMap(historia)) {
      if (anterior === null) continue;
      for (const { desde, hacia, tramo } of viajes({ sucesos, anterior, estado })) {
        expect(motor.examinar(anterior, desde)).not.toBeNull();
        expect(motor.examinar(estado, hacia)).not.toBeNull();
        expect(tramo?.[1]).toBeLessThanOrEqual(1);
        cuantos += 1;
      }
    }
    expect(cuantos).toBeGreaterThan(50);
  });

  it('un fallo mayor va al disco y uno menor, no', () => {
    const salen = historia(escena('fallo-mayor')).flatMap(({ estado, anterior, sucesos }) =>
      anterior === null ? [] : viajes({ sucesos, anterior, estado }).map(({ desde }) => desde),
    );
    expect(salen.filter((desde) => desde.startsWith('archivo-'))).toEqual(['archivo-calles-map/pagina-2']);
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

  it('nada mientras se atiende un fallo ni en las escenas que cuentan una historia', () => {
    const aMedias = historia(escena('libre')).find(({ estado }) => estado.enCurso !== null);
    if (aMedias === undefined) throw new Error('no hay ningún fallo');
    expect(accionesDelLector(aMedias.estado)).toEqual([]);
    for (const { configuracion } of escenarios.filter((una) => !una.configuracion.mandaElLector)) {
      expect(historia(configuracion).flatMap(({ estado }) => accionesDelLector(estado))).toEqual([]);
    }
  });

  it('puede crear dos hijos, y sus hojas tienen el sitio guardado desde el principio', () => {
    const deFork = (estado: EstadoDeFallos) =>
      accionesDelLector(estado).find((accion) => accion.tipo === 'mandar' && accion.orden.tipo === 'fork');
    const sitios = (estado: EstadoDeFallos) =>
      hojasDibujadas(estado).map(({ proceso, regiones }) => [proceso, regiones.map(({ nombre }) => nombre)]);
    let estado = enElPaso(escena('libre'), -1);
    const antes = sitios(estado);
    expect(antes).toEqual([
      ['A', ['datos']],
      ['B', ['fotos']],
      ['C', ['datos']],
      ['D', ['datos']],
    ]);
    for (const hijo of ['C', 'D']) {
      const crear = deFork(estado);
      if (crear === undefined) throw new Error(`no se puede crear ${hijo}`);
      ({ estado } = motor.reducir(estado, crear));
      expect(estado.procesos.at(-1)?.nombre).toBe(hijo);
      expect(sitios(estado)).toEqual(antes);
    }
    expect(deFork(estado)).toBeUndefined();
  });

  it('con cuatro procesos elige quién escribe y quién muere, y los hijos los crea la escena', () => {
    const configuracion = escena('rss-frente-a-pss');
    const ofrecido = historia(configuracion).flatMap(({ estado }) => accionesDelLector(estado));
    const ordenes = ofrecido.flatMap((accion) => (accion.tipo === 'mandar' ? [accion.orden] : []));
    expect(ordenes.some(({ tipo }) => tipo === 'fork')).toBe(false);
    const alFinal = accionesDelLector(enElPaso(configuracion, -1));
    for (const proceso of ['A', 'B', 'C'])
      expect(alFinal).toContainEqual({ tipo: 'mandar', orden: { tipo: 'terminar', proceso } });
  });

  it('cada ajuste lee lo que pone', () => {
    for (const ajuste of ajustes) {
      const libre = escena('libre');
      if (ajuste.clase === 'numero') expect(ajuste.leer(ajuste.poner(libre, 5))).toBe(5);
      if (ajuste.clase === 'activar') {
        for (const valor of [true, false]) expect(ajuste.leer(ajuste.poner(libre, valor))).toBe(valor);
      }
      if (ajuste.clase === 'elegir') {
        for (const { valor } of ajuste.opciones) expect(ajuste.leer(ajuste.poner(libre, valor))).toBe(valor);
      }
    }
    const proteger = ajustes.find(({ id }) => id === 'proteger');
    expect(proteger?.disponible?.({ ...escena('libre'), fork: 'todo' })).toBe(false);
  });
});
