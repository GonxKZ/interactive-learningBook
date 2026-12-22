import { describe, expect, it } from 'vitest';
import { estadosDeEscena } from './_pruebas/escena.ts';
import { mesaDeMaquinas } from './instrumento.ts';
import type { Estado } from './simulacion.ts';

const { motor } = mesaDeMaquinas;
const SEGUIR = { tipo: 'seguir' } as const;

const contada = (escena: string): readonly string[] =>
  estadosDeEscena(escena)[0]
    .slice(0, -1)
    .flatMap((estado) => motor.reducir(estado, SEGUIR).sucesos.map((suceso) => motor.narrar(suceso).texto));
const paso = (escena: string, cual: number): Estado => {
  const estado = estadosDeEscena(escena)[0][cual];
  if (estado === undefined) throw new Error('la escena es más corta');
  return estado;
};

describe('la historia de la avería', () => {
  it('se cuenta entera', () => {
    expect(contada('averia')).toEqual([
      'Sale de la cola «avería». Se le pregunta primero a «verde», el estado de más adentro.',
      'El estado «verde» no tiene nada escrito para «avería». Se le pregunta a «funcionando», que lo contiene.',
      'Lo trata «funcionando». Con «avería» hay que ir a «averiado».',
      'Sale de «verde».',
      'Sale de «funcionando».',
      'Entra en «averiado».',
      'Sale de la cola «tiempo». Se le pregunta primero a «averiado», el estado de más adentro.',
      'El estado «averiado» no tiene nada escrito para «tiempo» y no lo contiene nadie. El evento se olvida.',
      'Sale de la cola «reparado». Se le pregunta primero a «averiado», el estado de más adentro.',
      'Lo trata «averiado». Con «reparado» hay que ir a «funcionando».',
      'Sale de «averiado».',
      'Entra en «funcionando».',
      'Entra en «rojo».',
      'Sale de la cola «tiempo». Se le pregunta primero a «rojo», el estado de más adentro.',
      'Lo trata «rojo». Con «tiempo» hay que ir a «verde».',
      'Sale de «rojo».',
      'Entra en «verde».',
    ]);
  });

  it('cada paso se anuncia antes', () => {
    expect([0, 1, 2, 3, 5].map((cual) => motor.describir(SEGUIR, paso('averia', cual)))).toEqual([
      'Se saca «avería» de la cola y se le pregunta a «verde»',
      'El estado «verde» no sabe qué hacer con «avería»',
      'El estado «funcionando» se hace cargo de «avería»',
      'Se sale de «verde»',
      'Se entra en «averiado»',
    ]);
    expect(motor.describir(SEGUIR, paso('averia', 17))).toBe('No queda ningún evento');
  });
});

describe('lo que hace el lector', () => {
  const mandar = (estado: Estado, evento: string): string => {
    const [suceso] = motor.reducir(estado, { tipo: 'mandar', evento }).sucesos;
    return suceso === undefined ? '' : motor.narrar(suceso).texto;
  };

  it('mandar un evento', () => {
    expect(motor.describir({ tipo: 'mandar', evento: 'avería' }, paso('averia', 0))).toBe(
      'Llega el evento «avería»',
    );
    expect(mandar(paso('averia', 0), 'avería')).toBe('Llega «avería» y se pone en la cola.');
    expect(mandar(paso('averia', 2), 'avería')).toBe(
      'Llega «avería» con otro evento a medias. Se queda en la cola hasta que se acabe con él.',
    );
    expect(mandar(paso('averia', 0), 'lluvia')).toBe(
      'Esta máquina no tiene ninguna transición con «lluvia».',
    );
  });

  it('con la cola llena o sin nada que hacer', () => {
    const inicio = paso('averia', 0);
    const llena = { ...inicio, cola: Array.from({ length: 8 }, () => 'tiempo') };
    expect(mandar(llena, 'avería')).toBe('La cola está llena, y «avería» se pierde.');
    const [suceso] = motor.reducir({ ...inicio, cola: [] }, SEGUIR).sucesos;
    expect(suceso === undefined ? '' : motor.narrar(suceso).texto).toBe(
      'No queda ningún evento. La máquina se queda como está hasta que llegue otro.',
    );
  });
});
