import { describe, expect, it } from 'vitest';
import type { Franja } from './maquina.ts';
import { ejecutar, piezasQueTocan, queHayEn } from './maquina.ts';
import { motor } from './motor.ts';
import type { Configuracion, Modo, Visita } from './tipos.ts';

const VIRTUAL: Modo = { lenguaje: 'cpp', llamada: 'virtual' };

function preparar(
  modo: Modo,
  pasos: number,
  familia: Configuracion['familia'] = 'forma',
): { readonly franja: Franja; readonly visita: Visita } {
  let estado = motor.iniciar({
    franjas: [modo],
    figuras: [
      { tipo: 'rectangulo', medidas: [2, 3] },
      { tipo: 'circulo', medidas: [1] },
    ],
    operaciones: 1,
    familia,
    ajuste: true,
  });
  for (let paso = 0; paso < pasos; paso += 1) ({ estado } = motor.reducir(estado, { tipo: 'paso' }));
  const [franja] = estado.franjas;
  const visita = franja?.mundo.visitas[0];
  if (franja === undefined || visita === undefined) throw new Error('No hay ninguna franja');
  return { franja, visita };
}

describe('las piezas que toca la orden pendiente', () => {
  const tocar = (pasos: number, familia?: Configuracion['familia']): readonly string[] => {
    const { franja, visita } = preparar(VIRTUAL, pasos, familia);
    return piezasQueTocan(franja, visita);
  };

  it('son las palabras que se leen, la función a la que se salta y los campos', () => {
    expect([0, 1, 2, 3, 4, 5].map((pasos) => tocar(pasos))).toEqual([
      ['cpp/lista/1'],
      ['cpp/objeto-1/vptr'],
      ['cpp/tabla-rectangulo/area'],
      ['cpp/funcion-rectangulo-area'],
      ['cpp/objeto-1/ancho', 'cpp/objeto-1/alto'],
      [],
    ]);
  });

  it('con el ajuste, son él y la función a la que sigue', () => {
    expect(tocar(3, 'nombrado-y-forma')).toEqual(['cpp/ajuste-rectangulo-area']);
    expect(tocar(4, 'nombrado-y-forma')).toEqual([
      'cpp/ajuste-rectangulo-area',
      'cpp/funcion-rectangulo-area',
    ]);
  });

  it('no son ninguna si la dirección no lleva a nada', () => {
    const { franja, visita } = preparar(VIRTUAL, 0);
    expect(piezasQueTocan(franja, { ...visita, elemento: 8 })).toEqual([]);
    const { franja: alSaltar } = preparar(VIRTUAL, 3);
    expect(piezasQueTocan({ ...alSaltar, registros: {} }, visita)).toEqual([]);
  });
});

describe('una dirección que no es de nadie', () => {
  it('no lleva a ninguna función, y la llamada se acaba ahí', () => {
    const { franja, visita } = preparar(VIRTUAL, 3);
    const { franja: despues, suceso } = ejecutar({ ...franja, registros: { destino: 8 } }, visita);
    expect(despues.terminada).toBe(true);
    expect(suceso).toMatchObject({
      tipo: 'salta',
      funcion: 'ninguna función',
      piezas: ['cpp/procesador/rip'],
      papel: null,
    });
  });

  it('tampoco desde el ajuste', () => {
    const { franja, visita } = preparar(VIRTUAL, 4, 'nombrado-y-forma');
    const deVerdad = ejecutar(franja, visita);
    expect(deVerdad.suceso).toMatchObject({
      tipo: 'resta',
      funcion: '`Rectangulo::area`',
      piezas: ['cpp/procesador/rdi', 'cpp/procesador/rip', 'cpp/funcion-rectangulo-area'],
    });
    const sinFuncion = {
      ...franja,
      mundo: {
        ...franja.mundo,
        funciones: franja.mundo.funciones.filter(({ id }) => id !== 'cpp/funcion-rectangulo-area'),
      },
    };
    const { franja: despues, suceso } = ejecutar(sinFuncion, visita);
    expect(despues.terminada).toBe(true);
    expect(suceso).toMatchObject({
      funcion: 'ninguna función',
      piezas: ['cpp/procesador/rdi', 'cpp/procesador/rip'],
    });
  });

  it('al calcular, se lee como memoria sin usar y vale cero', () => {
    const { franja, visita } = preparar(VIRTUAL, 4);
    const { suceso } = ejecutar({ ...franja, registros: { rdi: 8 } }, visita);
    expect(suceso).toMatchObject({
      tipo: 'calcula',
      area: 0,
      campos: [
        { nombre: 'ancho', valor: 0, enSuLugar: 'memoria sin usar' },
        { nombre: 'alto', valor: 0, enSuLugar: 'memoria sin usar' },
      ],
    });
  });

  it('un campo de otra figura no es el suyo', () => {
    const { franja, visita } = preparar(VIRTUAL, 4);
    const otra = franja.mundo.visitas[1];
    const { suceso } = ejecutar({ ...franja, registros: { rdi: otra?.principio ?? 0 } }, visita);
    expect(suceso).toMatchObject({ tipo: 'calcula' });
    if (suceso.tipo !== 'calcula') return;
    expect(suceso.campos[0]).toMatchObject({ nombre: 'ancho', valor: 1, enSuLugar: 'Campo `r`' });
  });
});

describe('qué hay en una dirección', () => {
  it('es una función, el principio de un bloque o el bloque de la palabra', () => {
    const { franja } = preparar(VIRTUAL, 0);
    const { funciones, bloques, palabras } = franja.mundo;
    const donde = (id: string): number =>
      [...funciones, ...bloques, ...palabras].find((una) => una.id === id)?.direccion ?? 0;
    expect(queHayEn(franja, donde('cpp/funcion-circulo-area'))).toEqual({
      id: 'cpp/funcion-circulo-area',
      nombre: '`Circulo::area`',
    });
    expect(queHayEn(franja, donde('cpp/objeto-1'))).toEqual({ id: 'cpp/objeto-1', nombre: 'Rectángulo 1' });
    expect(queHayEn(franja, donde('cpp/objeto-1/alto'))).toEqual({
      id: 'cpp/objeto-1/alto',
      nombre: 'Rectángulo 1',
    });
    expect(queHayEn(franja, 8)).toBeNull();
  });

  it('el destino de una palabra se llama como la parte a la que apunta', () => {
    const { franja, visita } = preparar(VIRTUAL, 0, 'forma-y-nombrado');
    expect(ejecutar(franja, visita).suceso).toMatchObject({
      datos: [{ lleva: 'Parte `Forma` del rectángulo 1' }],
    });
    const alLeerLaTabla = preparar(VIRTUAL, 2);
    expect(ejecutar(alLeerLaTabla.franja, alLeerLaTabla.visita).suceso).toMatchObject({
      datos: [{ lleva: '`Rectangulo::area`' }],
    });
  });
});
