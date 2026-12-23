import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { motor } from './motor.ts';
import { examinar, piezas } from './piezas.ts';

const configuracion: Configuracion = {
  semilla: 3,
  cuantas: 8,
  reparto: 'mezcladas',
  bytesDeDibujo: 16,
  consulta: ['posicion', 'vida'],
  grupo: false,
  bitsDeGeneracion: 12,
  guion: [],
};
const de = (cambios: Partial<Configuracion> = {}): Estado => motor.iniciar({ ...configuracion, ...cambios });
const tras = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
function pieza(estado: Estado, id: string): PiezaViva {
  const suya = examinar(estado, id);
  if (suya === null) throw new Error(`No existe «${id}»`);
  return suya;
}
const cifras = (estado: Estado, id: string): Readonly<Record<string, string>> =>
  Object.fromEntries((pieza(estado, id).cifras ?? []).map(({ nombre, valor }) => [nombre, valor]));
const CON_VENENO: Accion = { tipo: 'crear', componentes: ['veneno'] };

describe('una entidad', () => {
  it('sabe dónde está cada cosa suya en las dos maneras de guardar', () => {
    const estado = tras(de(), { tipo: 'crear', componentes: ['vida', 'posicion'] });
    const suya = pieza(estado, 'entidad-8');
    expect(suya).toMatchObject({ padre: 'entidades', nombre: 'Entidad 8', valor: 'Posición, Vida' });
    // Cada relación lleva a una pieza que dice ser de esta entidad.
    expect(suya.relaciones).toHaveLength(3);
    for (const { hacia } of suya.relaciones) {
      expect(pieza(estado, hacia).valor).toContain('Entidad 8');
      expect(pieza(estado, hacia).relaciones.map((una) => una.hacia)).toEqual(['entidad-8']);
    }
    expect(cifras(estado, 'entidad-8')).toEqual({ 'Índice y generación': '8 · generación 0' });
  });

  it('puede no tener nada, y muerta no está', () => {
    const estado = tras(de(), { tipo: 'crear', componentes: [] }, { tipo: 'destruir', indice: 2 });
    expect(pieza(estado, 'entidad-8').valor).toBe('Sin componentes');
    expect(examinar(estado, 'entidad-2')).toBeNull();
    expect(pieza(estado, 'entidades')).toMatchObject({ valor: '8 vivas y 1 índice libre' });
    expect(pieza(estado, 'entidades').partes).not.toContain('entidad-2');
    expect(pieza(de(), 'entidades').valor).toBe('8 vivas y 0 índices libres');
  });
});

describe('los conjuntos', () => {
  it('cuentan las casillas que no usa nadie', () => {
    const estado = tras(de(), CON_VENENO);
    // Con ocho mezclas, cuatro llevan veneno; la novena, también.
    expect(pieza(estado, 'dispersos/veneno')).toMatchObject({
      nombre: 'El conjunto del veneno',
      valor: '5 entidades',
    });
    expect(pieza(estado, 'dispersos/vida').nombre).toBe('El conjunto de la vida');
    const { 'Casillas del disperso': casillas, 'Casillas vacías': vacias } = cifras(
      estado,
      'dispersos/veneno',
    );
    expect([casillas, vacias]).toEqual(['9', '4']);
    expect(cifras(de({ bytesDeDibujo: 64 }), 'dispersos/dibujo')['Bytes de cada valor']).toBe('64');
  });

  it('en la parte del grupo, el mismo lugar es de la misma entidad', () => {
    const estado = de({ grupo: true });
    const { valor, relaciones } = pieza(estado, 'grupo');
    expect(valor).toBe('4 entidades');
    expect(relaciones.map(({ hacia }) => hacia)).toEqual(['dispersos/posicion', 'dispersos/vida']);
    const quien = (id: string) => pieza(estado, id).relaciones[0]?.hacia;
    for (const lugar of [0, 1, 2, 3]) {
      expect(quien(`dispersos/posicion/lugar-${lugar}`)).toBe(quien(`dispersos/vida/lugar-${lugar}`));
      expect(pieza(estado, `dispersos/vida/lugar-${lugar}`).explicacion).toContain('parte del grupo');
    }
    expect(pieza(estado, 'dispersos/posicion/lugar-4').explicacion).not.toContain('parte del grupo');
    expect(pieza(estado, 'dispersos/veneno/lugar-0').explicacion).not.toContain('parte del grupo');
    expect(pieza(estado, 'dispersos').partes).toContain('grupo');
  });

  it('sin grupo, no hay pieza del grupo', () => {
    expect(examinar(de(), 'grupo')).toBeNull();
    expect(pieza(de(), 'dispersos').partes).not.toContain('grupo');
  });
});

describe('las tablas', () => {
  it('se llaman como lo que tienen y dicen si le sirven a la consulta', () => {
    const estado = tras(de(), CON_VENENO, { tipo: 'crear', componentes: [] });
    expect(pieza(estado, 'tablas').partes).toHaveLength(11);
    expect(pieza(estado, 'tabla-8')).toMatchObject({ nombre: 'Tabla 8: veneno', valor: '1 fila' });
    expect(pieza(estado, 'tabla-8').explicacion).toContain('no le sirve');
    expect(pieza(estado, 'tabla-9').explicacion).toContain('Solo guarda quiénes son');
    const encajan = pieza(estado, 'consulta').relaciones.map(({ hacia }) => hacia);
    expect(encajan).toHaveLength(4);
    for (const id of encajan) {
      expect(pieza(estado, id).nombre).toContain('vida');
      expect(pieza(estado, id).explicacion).toContain('Está en la lista');
    }
  });

  it('una fila enseña sus valores, y la tabla, lo que pesa cada una', () => {
    const estado = tras(de(), { tipo: 'crear', componentes: ['posicion', 'dibujo'] });
    expect(cifras(estado, 'tabla-8')).toEqual({ 'Bytes de cada fila': '24' });
    expect(Object.keys(cifras(estado, 'tabla-8/fila-0'))).toEqual(['Posición', 'Dibujo']);
    // Son los mismos datos que en los conjuntos.
    const { Posición: dato } = cifras(estado, 'tabla-8/fila-0');
    expect(pieza(estado, 'dispersos/posicion/lugar-8').valor).toBe(`Entidad 8, ${dato}`);
  });

  it('las vacías se quedan', () => {
    const vaciada = tras(de(), CON_VENENO, { tipo: 'destruir', indice: 8 });
    expect(pieza(vaciada, 'tabla-8')).toMatchObject({ valor: '0 filas', partes: [] });
    expect(cifras(vaciada, 'tablas')).toMatchObject({ Tablas: '9', 'Tablas vacías': '1' });
  });

  it('el registro apunta a la fila de cada una', () => {
    const estado = tras(de(), { tipo: 'destruir', indice: 0 });
    const { valor, relaciones } = pieza(estado, 'registro');
    expect(valor).toBe('7 entidades');
    expect(relaciones.map(({ hacia }) => pieza(estado, hacia).valor)).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((indice) => `Entidad ${indice}`),
    );
  });
});

describe('la consulta', () => {
  it('dice por dónde empieza y cuántas encuentra', () => {
    const { nombre, valor, explicacion } = pieza(de(), 'consulta');
    expect({ nombre, valor }).toEqual({ nombre: 'La consulta: posición + vida', valor: '4 entidades' });
    expect(explicacion).toContain('empieza por el más corto, el de la vida');
    expect(cifras(de(), 'consulta')).toMatchObject({
      'Entidades por las que pasan los conjuntos': '4',
      'Preguntas a otros conjuntos': '4',
      'Entidades por las que pasan las tablas': '4',
    });
    expect(pieza(de({ consulta: ['posicion', 'dibujo'] }), 'consulta').explicacion).toContain(
      'el del dibujo',
    );
  });

  it('con grupo no pregunta', () => {
    const estado = de({ grupo: true });
    expect(pieza(estado, 'consulta').explicacion).toContain('recorren solo su parte');
    expect(cifras(estado, 'consulta')['Preguntas a otros conjuntos']).toBe('0');
  });

  it('a medias, dice en qué parada va', () => {
    expect(pieza(tras(de(), { tipo: 'consultar' }), 'consulta').valor).toBe('Parada 1');
  });
});

describe('los apuntes', () => {
  it('aparecen cuando alguien se guarda uno, o si el guion lo va a hacer', () => {
    expect(piezas(de())).toEqual(['entidades', 'dispersos', 'tablas', 'consulta']);
    expect(piezas(de({ guion: [{ tipo: 'apuntar', indice: 0 }] }))).toContain('apuntes');
    const estado = tras(de(), { tipo: 'apuntar', indice: 3 });
    expect(piezas(estado)).toContain('apuntes');
    expect(pieza(estado, 'apuntes')).toMatchObject({ valor: '1 apunte', partes: ['apunte-0'] });
  });

  it('dicen a quién llevan ahora', () => {
    const apuntado = tras(de(), { tipo: 'apuntar', indice: 3 });
    const relaciones = (estado: Estado) => pieza(estado, 'apunte-0').relaciones.map(({ hacia }) => hacia);
    expect(pieza(apuntado, 'apunte-0').valor).toBe('3 · generación 0: lleva a su entidad');
    expect(relaciones(apuntado)).toEqual(['entidad-3']);
    const muerta = tras(apuntado, { tipo: 'destruir', indice: 3 });
    expect(pieza(muerta, 'apunte-0')).toMatchObject({
      valor: '3 · generación 0: no lleva a nadie',
      explicacion: 'En el índice 3 no hay nadie ahora.',
      relaciones: [],
    });
    const otra = tras(muerta, CON_VENENO);
    expect(pieza(otra, 'apunte-0').explicacion).toBe('En el índice 3 está ahora la generación 1.');
    const sin = tras(
      de({ bitsDeGeneracion: 0 }),
      { tipo: 'apuntar', indice: 3 },
      { tipo: 'destruir', indice: 3 },
      CON_VENENO,
    );
    expect(pieza(sin, 'apunte-0').valor).toBe('Índice 3: lleva a otra entidad');
    expect(relaciones(sin)).toEqual(['entidad-3']);
    expect(pieza(sin, 'apuntes').explicacion).toContain('solo es el índice');
    expect(pieza(sin, 'apunte-0').explicacion).toContain('no hay manera de saber si es la misma');
    expect(cifras(sin, 'entidad-3')).toEqual({ Índice: 'índice 3' });
    expect(pieza(otra, 'apuntes').explicacion).toContain('la generación que tenía');
  });
});

describe('lo gastado', () => {
  it('se ve en las dos, con la misma cuenta de cambios', () => {
    const estado = tras(de(), { tipo: 'rafaga', cambios: 5 });
    expect(pieza(estado, 'dispersos').valor).toMatch(/^5 cambios, .* copiados$/u);
    expect(pieza(estado, 'tablas').valor).toMatch(/^5 cambios, .* copiados$/u);
    expect(cifras(estado, 'dispersos')).toHaveProperty('Líneas de caché');
    expect(Number(cifras(estado, 'tablas')['Componentes copiados'])).toBe(estado.gasto.tablas.copias);
  });
});

describe('lo que no existe', () => {
  it.each([
    'nada',
    'entidad-99',
    'entidad-01',
    'tabla-99',
    'tabla-0/fila-99',
    'tabla-99/fila-0',
    'dispersos/nada',
    'dispersos/vida/lugar-99',
    'apunte-0',
  ])('%s', (id) => {
    expect(examinar(de(), id)).toBeNull();
  });
});
