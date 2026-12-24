import { describe, expect, it } from 'vitest';
import { mesaDelRecorridoAnidado } from '#dominio/instrumentos/ins-recorrido-bidimensional/instrumento.ts';
import type {
  Accion,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-recorrido-bidimensional/motor.ts';
import { ajustes } from './ajustes.ts';
import { filasDibujadas, lineasTomadas } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

const { motor, escenarios } = mesaDelRecorridoAnidado;

function escena(id: string, historia: 0 | 1 = 0): Configuracion {
  const suya = escenarios.find((una) => una.id === id);
  const configuracion = historia === 0 ? suya?.configuracion : suya?.comparar?.configuracion;
  if (configuracion === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return configuracion;
}

const pasos = (configuracion: Configuracion, cuantos: number): Estado => {
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < cuantos; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
};

const dar = (estado: Estado, accion: Accion) => {
  const paso = motor.reducir(estado, accion);
  return viajes({ sucesos: paso.sucesos, estado: paso.estado });
};

describe('la cuadrícula', () => {
  it('cada fila enseña dónde está lo suyo cuando se sabe, y no antes', () => {
    const cuatro = escena('veinticuatro');
    const numeros = (paso: number) =>
      filasDibujadas(pasos(cuatro, paso))
        .slice(0, 2)
        .map(({ fisica, marco }) => [fisica, marco]);
    expect(numeros(0)).toEqual([
      [37, null],
      [null, null],
    ]);
    expect(numeros(4)[0]?.[1]).not.toBeNull();
    expect(numeros(4)[1]).toEqual([null, null]);
    expect(numeros(5)[1]?.[0]).not.toBeNull();
    expect(numeros(9)[1]?.[1]).not.toBeNull();
  });

  it('señala la lectura que se acaba de hacer y la que viene', () => {
    const señaladas = (paso: number) =>
      filasDibujadas(pasos(escena('veinticuatro'), paso))
        .flatMap(({ casillas }) => casillas)
        .flatMap(({ id, ahora, toca }) => [
          ...(ahora ? [`ahora ${id}`] : []),
          ...(toca ? [`toca ${id}`] : []),
        ]);
    expect(señaladas(0)).toEqual(['toca fila-1/hipervisor-1']);
    expect(señaladas(5)).toEqual(['ahora fila-1/invitado', 'toca fila-2/hipervisor-1']);
    expect(señaladas(24)).toEqual(['ahora fila-5/hipervisor-4']);
  });

  it('sin hipervisor solo queda la columna del invitado, y ningún marco', () => {
    const filas = filasDibujadas(pasos(escena('veinticuatro', 1), 4));
    expect(filas.map(({ casillas }) => casillas.length)).toEqual([1, 1, 1, 1, 0]);
    expect(filas.every(({ marco }) => marco === null)).toBe(true);
  });

  it('las filas que el procesador ya sabe no enseñan ningún número', () => {
    const segunda = pasos(escena('la-pagina-de-al-lado'), 25);
    expect(filasDibujadas(segunda).map(({ sobra }) => sobra)).toEqual([true, true, true, false, false]);
    expect(filasDibujadas(segunda)[0]?.fisica).toBeNull();
    expect(lineasTomadas(segunda)).toBe(3);
  });
});

describe('lo que se mueve', () => {
  it('el número que da el invitado baja a la fila siguiente', () => {
    const antes = pasos(escena('veinticuatro'), 4);
    const fisica = filasDibujadas(pasos(escena('veinticuatro'), 5))[1]?.fisica;
    expect(dar(antes, { tipo: 'leer' })).toEqual([
      { desde: 'fila-1/invitado', hacia: 'fila-2', que: String(fisica), tramo: [0, 1] },
    ]);
  });

  it('lo que se apunta sale después de saberlo', () => {
    const antes = pasos(escena('la-pagina-de-al-lado'), 3);
    expect(dar(antes, { tipo: 'leer' }).map(({ desde, hacia, tramo }) => [desde, hacia, tramo])).toEqual([
      ['fila-1/hipervisor-4', 'fila-1', [0, 0.5]],
      ['fila-1', 'guardado/fisicas', [0.5, 1]],
    ]);
  });

  it('la segunda página empieza por lo que ya se recordaba', () => {
    const antes = pasos(escena('la-pagina-de-al-lado'), 24);
    expect(dar(antes, { tipo: 'otra-pagina' }).map(({ desde, hacia }) => [desde, hacia])).toEqual([
      ['guardado/tablas', 'fila-4'],
      ['guardado/fisicas', 'fila-4'],
    ]);
  });

  it('solo se ofrece acabar la fila si queda más de una lectura, y olvidar si hay algo guardado', () => {
    const tipos = (paso: number) =>
      accionesDelLector(pasos(escena('la-pagina-de-al-lado'), paso)).map(({ tipo }) => tipo);
    expect(tipos(0)).toEqual(['acabar-la-fila']);
    expect(tipos(4)).toEqual(['olvidar']);
    expect(tipos(5)).toEqual(['acabar-la-fila', 'olvidar']);
  });
});

describe('los ajustes', () => {
  it('al cambiar los niveles del invitado, las páginas siguen estando donde estaban', () => {
    const niveles = ajustes.find(({ id }) => id === 'invitado');
    const paginas = ajustes.find(({ id }) => id === 'paginas');
    if (niveles?.clase !== 'numero' || paginas?.clase !== 'elegir') throw new Error('faltan ajustes');
    for (const { valor } of paginas.opciones) {
      const puesta = paginas.poner(escena('libre'), valor);
      expect(paginas.leer(puesta)).toBe(valor);
      const con = niveles.poner(puesta, 3);
      expect(con.separadas.every((nivel) => nivel >= 1 && nivel <= 3)).toBe(true);
      expect(paginas.leer(con)).toBe(valor);
    }
  });
});
