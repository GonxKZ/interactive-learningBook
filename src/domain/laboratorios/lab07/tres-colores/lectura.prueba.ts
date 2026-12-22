import { describe, expect, it } from 'vitest';
import { claveDe } from '#aplicacion/laboratorio/datos.ts';
import { contarHistoria, loQueSeLee } from '../comun/_pruebas/lectura.ts';
import { caminoMasCorto } from '../../nucleo/historias.ts';
import { mesaDeTresColores as mesa } from './mesa.ts';
import { escondidos } from './monton.ts';
import type { Accion, Configuracion, Estado, Instruccion } from './tipos.ts';

const { motor } = mesa;
const PROGRAMA: Accion = { tipo: 'avanzar', quien: 'programa' };
const RECOLECTOR: Accion = { tipo: 'avanzar', quien: 'recolector' };
const escribir = (instruccion: Instruccion): Accion => ({ tipo: 'instruccion', instruccion });

const escena = (id: string) => {
  const encontrada = mesa.escenarios.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
};

const pequeno: Configuracion = {
  celdas: 12,
  algoritmo: 'marcar-y-barrer',
  modo: 'concurrente',
  barrera: 'borrado',
  objetos: [
    { id: 'a', tamano: 3, campos: ['b', null] },
    { id: 'b', tamano: 2, campos: [null] },
  ],
  raices: [
    { nombre: 'x', tipo: 'pila', objeto: 'a' },
    { nombre: 'r', tipo: 'registro', objeto: null },
  ],
  programa: [{ tipo: 'usar', objeto: 'b' }],
};

const generacional: Configuracion = {
  ...pequeno,
  celdas: 16,
  algoritmo: 'generacional',
  generaciones: { eden: 6, superviviente: 2, umbral: 2, tarjeta: 4, barreraDeTarjetas: true },
  objetos: [
    { id: 'v', tamano: 3, campos: ['y', null], vieja: true },
    { id: 'y', tamano: 2, campos: [null] },
  ],
  raices: [{ nombre: 'x', tipo: 'pila', objeto: 'v' }],
  programa: [],
};

const historias: readonly { titulo: string; configuracion: Configuracion; acciones: readonly Accion[] }[] = [
  {
    titulo: 'El lector se equivoca de todas las maneras',
    configuracion: pequeno,
    acciones: [
      RECOLECTOR,
      escribir({ tipo: 'usar', objeto: 'q' }),
      escribir({ tipo: 'usar', objeto: 'b' }),
      escribir({ tipo: 'apuntar', raiz: 'nada', hacia: 'a' }),
      escribir({ tipo: 'crear', raiz: 'nada', tamano: 2, campos: 1 }),
      escribir({ tipo: 'enlazar', objeto: 'b', campo: 1, hacia: null }),
      escribir({ tipo: 'enlazar', objeto: 'b', campo: 3, hacia: null }),
      escribir({ tipo: 'crear', raiz: 'r', tamano: 1, campos: 1 }),
      escribir({ tipo: 'crear', raiz: 'r', tamano: 13, campos: 2 }),
      escribir({ tipo: 'crear', raiz: 'r', tamano: 2, campos: 1, id: 'a' }),
      escribir({ tipo: 'crear', raiz: 'r', tamano: 2, campos: 1, id: 'Mal' }),
      { tipo: 'cambiar-modo', modo: 'parado' },
      { tipo: 'cambiar-tarjetas', activa: true },
      escribir({ tipo: 'recolectar' }),
      escribir({ tipo: 'crear', raiz: 'r', tamano: 2, campos: 1 }),
      escribir({ tipo: 'crear', raiz: 'r', tamano: 9, campos: 0 }),
      { tipo: 'completar' },
      RECOLECTOR,
      escribir({ tipo: 'enlazar', objeto: 'a', campo: 0, hacia: null }),
      escribir({ tipo: 'usar', objeto: 'b' }),
      { tipo: 'cambiar-barrera', barrera: 'borrado' },
      { tipo: 'cambiar-barrera', barrera: 'insercion' },
      { tipo: 'cambiar-barrera', barrera: 'ninguna' },
      { tipo: 'cambiar-barrera', barrera: 'borrado' },
      { tipo: 'cambiar-modo', modo: 'parado' },
      { tipo: 'cambiar-modo', modo: 'concurrente' },
      { tipo: 'cambiar-compactacion', activa: true },
      { tipo: 'cambiar-compactacion', activa: false },
      escribir({ tipo: 'crear', raiz: 'r', tamano: 9, campos: 0 }),
      escribir({ tipo: 'usar', objeto: 'a' }),
      { tipo: 'completar' },
      PROGRAMA,
      PROGRAMA,
      RECOLECTOR,
    ],
  },
  {
    titulo: 'El programa se queda sin sitio mientras se marca',
    configuracion: {
      ...pequeno,
      programa: [
        { tipo: 'apuntar', raiz: 'x', hacia: null },
        { tipo: 'crear', raiz: 'r', tamano: 9, campos: 0 },
      ],
    },
    acciones: [
      RECOLECTOR,
      PROGRAMA,
      PROGRAMA,
      PROGRAMA,
      { tipo: 'completar' },
      PROGRAMA,
      { tipo: 'completar' },
      PROGRAMA,
    ],
  },
  {
    titulo: 'Un objeto que no cabe ni recolectando',
    configuracion: {
      ...pequeno,
      modo: 'parado',
      programa: [{ tipo: 'crear', raiz: 'r', tamano: 9, campos: 0 }],
    },
    acciones: [
      PROGRAMA,
      PROGRAMA,
      { tipo: 'completar' },
      PROGRAMA,
      PROGRAMA,
      RECOLECTOR,
      { tipo: 'completar' },
    ],
  },
  {
    titulo: 'La generación vieja se llena',
    configuracion: generacional,
    acciones: [
      { tipo: 'cambiar-barrera', barrera: 'borrado' },
      { tipo: 'cambiar-tarjetas', activa: true },
      { tipo: 'cambiar-tarjetas', activa: false },
      { tipo: 'cambiar-tarjetas', activa: true },
      escribir({ tipo: 'enlazar', objeto: 'v', campo: 1, hacia: 'y' }),
      { tipo: 'completar' },
      escribir({ tipo: 'enlazar', objeto: 'y', campo: 0, hacia: 'v' }),
      { tipo: 'completar' },
      escribir({ tipo: 'crear', raiz: 'x', tamano: 4, campos: 1 }),
      { tipo: 'completar' },
      { tipo: 'cambiar-tarjetas', activa: false },
    ],
  },
  {
    titulo: 'El lector deja al programa sin su objeto',
    configuracion: { ...pequeno, modo: 'parado' },
    acciones: [escribir({ tipo: 'enlazar', objeto: 'a', campo: 0, hacia: null }), PROGRAMA, PROGRAMA],
  },
  {
    titulo: 'Quien copia no usa la barrera del marcado',
    configuracion: { ...pequeno, celdas: 24, algoritmo: 'copiar' },
    acciones: [
      { tipo: 'cambiar-barrera', barrera: 'ninguna' },
      { tipo: 'cambiar-compactacion', activa: true },
      { tipo: 'completar' },
      { tipo: 'completar' },
    ],
  },
];

describe('lo que se lee en la mesa de los tres colores', () => {
  it('está escrito como se revisó', async () => {
    const otras = historias.map(({ titulo, configuracion, acciones }) => ({
      titulo,
      partida: motor.iniciar(configuracion),
      acciones,
    }));
    await expect(loQueSeLee(mesa, otras)).toMatchFileSnapshot('./_pruebas/lo-que-se-lee.txt');
  });
});

describe('la intercalación más corta que pierde un objeto', () => {
  const limites = { claveDe, maximo: 10_000 };
  const buscar = (id: string, condicion: (estado: Estado) => boolean) =>
    caminoMasCorto(motor, escena(id), condicion, limites);

  it('sin barrera, bastan cuatro pasos para esconderlo y nueve para borrarlo', () => {
    const escondido = buscar('marcado-concurrente-sin-barrera', (estado) => escondidos(estado).length > 0);
    if (escondido.clase !== 'encontrado') throw new Error('No se ha encontrado');
    expect(escondido.historia.camino).toEqual([RECOLECTOR, RECOLECTOR, PROGRAMA, PROGRAMA]);

    const borrado = buscar('marcado-concurrente-sin-barrera', ({ liberados }) =>
      liberados.some(({ enUso }) => enUso),
    );
    if (borrado.clase !== 'encontrado') throw new Error('No se ha encontrado');
    expect(borrado.historia.camino).toHaveLength(9);
  });

  it('con la barrera de borrado no existe', () => {
    expect(buscar('barrera-satb', (estado) => escondidos(estado).length > 0)).toEqual({ clase: 'no-existe' });
  });
});

describe('contar una historia', () => {
  it('se detiene cuando no queda nada por ocurrir', () => {
    const { lineas, estados } = contarHistoria(motor, motor.iniciar(pequeno), motor.siguiente, 9);
    expect(estados).toHaveLength(2);
    expect(lineas[0]).toBe('1. El programa ejecuta `leer(b)` [1 celda tocada]');
  });
});
