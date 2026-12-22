import { describe, expect, it } from 'vitest';
import { describir, narrar } from './narracion.ts';
import {
  iniciar,
  reducir,
  type Accion,
  type Configuracion,
  type Estado,
  type Suceso,
} from './planificador.ts';

const motor = { tarea: 0, nombre: 'motor' };
const radio = { tarea: 1, nombre: 'radio' };
const sensor = { tarea: 2, nombre: 'sensor' };

describe('narrar', () => {
  const entra = { tipo: 'entra', politica: 'expropiativa', quien: motor, deja: null, turno: false } as const;

  it.each<[Suceso, string]>([
    [{ ...entra, espera: 0 }, 'Coge el procesador «motor».'],
    [{ ...entra, espera: 4 }, 'Coge el procesador «motor», que llevaba 4 ms esperando.'],
    [{ ...entra, espera: null }, 'Vuelve «motor» y sigue por donde iba.'],
    [{ ...entra, deja: radio, espera: 0 }, 'La tarea «motor» le quita el procesador a «radio».'],
    [
      { ...entra, deja: radio, turno: true, espera: 3 },
      'Le toca el turno a «motor», que llevaba 3 ms esperando.',
    ],
    [
      { ...entra, deja: radio, turno: true, espera: null },
      'Le toca el turno a «motor», que sigue por donde iba.',
    ],
    [
      { ...entra, deja: radio, espera: 2 },
      'La tarea «motor», que llevaba 2 ms esperando, le quita el procesador a «radio».',
    ],
    [
      { ...entra, deja: radio, espera: null },
      'La tarea «motor» le quita el procesador a «radio» y sigue por donde iba.',
    ],
    [{ ...entra, politica: 'superbucle', espera: 0 }, 'El bucle llega a «motor» y la llama.'],
    [
      { ...entra, politica: 'superbucle', espera: 16 },
      'El bucle llega a «motor», que llevaba 16 ms esperando, y la llama.',
    ],
  ])('cuenta quién entra y cómo: %j', (suceso, texto) => {
    expect(narrar(suceso)).toEqual({ texto, piezas: ['tarea-1', 'procesador', 'listas'] });
  });

  it.each<[Suceso, string, readonly string[]]>([
    [{ tipo: 'corre', quien: radio, desde: 2, hasta: 7 }, 'Corre «radio» del 2 al 7.', ['reloj', 'tarea-2']],
    [
      { tipo: 'descansa', desde: 2, hasta: 7 },
      'Nadie tiene nada que hacer del 2 al 7, y el procesador descansa.',
      ['reloj'],
    ],
    [
      { tipo: 'acaba', quien: radio, ahora: 7, atrasadas: 0 },
      'Acaba «radio» en el 7 y no tiene nada más que hacer hasta la próxima vez.',
      ['tarea-2', 'procesador'],
    ],
    [
      { tipo: 'acaba', quien: radio, ahora: 7, atrasadas: 1 },
      'Acaba «radio» en el 7, y todavía tiene un trabajo atrasado.',
      ['tarea-2', 'procesador'],
    ],
    [
      { tipo: 'acaba', quien: radio, ahora: 7, atrasadas: 2 },
      'Acaba «radio» en el 7, y todavía tiene 2 trabajos atrasados.',
      ['tarea-2', 'procesador'],
    ],
    [
      { tipo: 'despierta', quien: radio, ahora: 7 },
      'En el 7 despierta «radio», que pasa a la lista.',
      ['tarea-2', 'listas'],
    ],
    [
      { tipo: 'le-toca', quien: radio, ahora: 7 },
      'En el 7 le toca a «radio». El bucle la llamará cuando llegue a ella.',
      ['tarea-2', 'listas'],
    ],
    [
      { tipo: 'se-acumula', quien: radio, ahora: 7 },
      'En el 7 le vuelve a tocar a «radio», que no ha acabado lo anterior.',
      ['tarea-2/vencidas'],
    ],
    [
      { tipo: 'fin-de-turno', quien: radio, ahora: 7 },
      'Llega el tic del 7. A «radio» se le ha acabado el turno, porque hay otra con su misma prioridad.',
      ['tarea-2'],
    ],
    [
      { tipo: 'tic', ahora: 7, sigue: motor, espera: [radio], motivo: 'menos-urgentes' },
      'Llega el tic del 7. Espera «radio», y «motor» sigue porque es la más urgente.',
      ['tarea-1'],
    ],
    [
      { tipo: 'tic', ahora: 7, sigue: motor, espera: [radio, sensor], motivo: 'sin-turnos' },
      'Llega el tic del 7. Esperan «radio» y «sensor», y «motor» sigue porque los turnos entre iguales están apagados.',
      ['tarea-1'],
    ],
    [
      { tipo: 'tic', ahora: 7, sigue: motor, espera: [motor, radio, sensor], motivo: 'cooperativo' },
      'Llega el tic del 7. Esperan «motor», «radio» y «sensor», y «motor» sigue porque aquí nadie quita el procesador.',
      ['tarea-1'],
    ],
    [
      { tipo: 'suspendida', quien: radio },
      'Queda apartada «radio». No la despertarán ni el reloj ni un aviso.',
      ['tarea-2', 'suspendidas'],
    ],
    [
      { tipo: 'reanudada', quien: radio },
      'Vuelve a la lista «radio». Lo que le tocaba mientras estuvo apartada se ha perdido.',
      ['tarea-2', 'suspendidas'],
    ],
  ])('cuenta lo que pasa: %j', (suceso, texto, piezas) => {
    expect(narrar(suceso)).toEqual({ texto, piezas });
  });

  it.each<[Suceso, string]>([
    [{ tipo: 'ya-suspendida', quien: radio }, 'Ya estaba apartada «radio».'],
    [
      { tipo: 'no-estaba-suspendida', quien: radio },
      'No hay nada que reanudar, porque «radio» no estaba apartada.',
    ],
    [{ tipo: 'no-oye', quien: radio }, 'El aviso no despierta a «radio», porque está apartada.'],
    [{ tipo: 'no-existe' }, 'No hay ninguna tarea con ese número.'],
    [
      { tipo: 'sin-planificador' },
      'Un superbucle no puede apartar una función: la llama en cada vuelta, esté como esté.',
    ],
    [
      { tipo: 'nada-que-hacer' },
      'Ya no puede ocurrir nada más, porque nada va a cambiar quién tiene el procesador.',
    ],
  ])('explica lo que no procede sin señalar ninguna pieza: %j', (suceso, texto) => {
    expect(narrar(suceso)).toEqual({ texto });
  });
});

describe('describir', () => {
  const configuracion: Configuracion = {
    politica: 'expropiativa',
    turnos: true,
    tic: 1,
    tareas: [{ nombre: 'motor', prioridad: 1, ritmo: { periodo: 5, trabajo: 1 } }],
  };
  const seguir: Accion = { tipo: 'seguir' };
  const tras = (pasos: number): Estado =>
    Array.from({ length: pasos }).reduce<Estado>(
      (estado) => reducir(estado, seguir).estado,
      iniciar(configuracion),
    );

  it.each<[number, string]>([
    [0, 'Entra «motor»'],
    [1, 'Corre «motor» hasta el 1'],
    [2, 'El procesador descansa hasta el 5'],
  ])('dice qué va a pasar tras %i pasos', (pasos, texto) => {
    expect(describir(seguir, tras(pasos))).toBe(texto);
  });

  it('dice qué hace cada cosa que puede hacer el lector', () => {
    const acciones = ['avisar', 'suspender', 'reanudar'] as const;
    expect(acciones.map((tipo) => describir({ tipo, tarea: 0 }, tras(0)))).toEqual([
      'Llega un aviso para «motor»',
      'Se aparta «motor»',
      'Se reanuda «motor»',
    ]);
    expect(describir({ tipo: 'avisar', tarea: 3 }, tras(0))).toBe('No hay ninguna tarea con ese número');
  });

  it('dice que no queda nada si no queda nada', () => {
    expect(describir(seguir, iniciar({ ...configuracion, tareas: [] }))).toBe('No queda nada por ocurrir');
  });
});
