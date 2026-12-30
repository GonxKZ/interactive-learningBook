import { describe, expect, it } from 'vitest';
import { mesaDeMaquinas } from './instrumento.ts';
import { escribirEventos, escribirMaquina, leerEventos, leerMaquina } from './maquina-escrita.ts';
import type { Maquina } from './maquina.ts';

const SEMAFORO = `funcionando, empieza por rojo: avería a averiado
verde, dentro de funcionando: tiempo a ámbar
ámbar, dentro de funcionando: tiempo a rojo
rojo, dentro de funcionando: tiempo a verde
averiado: reparado a funcionando`;

const leida = (escrito: string, empezaba = 'verde'): Maquina => {
  const maquina = leerMaquina(escrito, empezaba);
  if ('error' in maquina) throw new Error(maquina.error);
  return maquina;
};

describe('la máquina escrita', () => {
  it('la del semáforo se lee entera', () => {
    const escena = mesaDeMaquinas.escenarios.find(({ id }) => id === 'libre');
    if (escena === undefined) throw new Error('No hay escena libre');
    expect(escribirMaquina(escena.configuracion.maquina)).toBe(SEMAFORO);
    expect(escribirMaquina(leida(SEMAFORO))).toBe(SEMAFORO);
  });

  it('hace lo mismo que la de la escena, aunque se llamen de otra manera por dentro', () => {
    const { motor } = mesaDeMaquinas;
    let estado = motor.iniciar({ maquina: leida(SEMAFORO), llegan: ['tiempo', 'avería', 'reparado'] });
    for (let paso = 0; paso < 40; paso += 1) {
      const accion = motor.siguiente(estado);
      if (accion === null) break;
      ({ estado } = motor.reducir(estado, accion));
    }
    expect(estado.activos).toEqual(['funcionando', 'rojo']);
    expect(estado.atendidos.map(({ por }) => por)).toEqual(['verde', 'funcionando', 'averiado']);
  });

  it('un estado puede tener dos palabras y varias salidas', () => {
    const { estados, transiciones } = leida('roto en rojo : tocan a otro , vale a otro\n\n  otro', 'x');
    expect(estados.map(({ nombre }) => nombre)).toEqual(['roto en rojo', 'otro']);
    expect(transiciones).toHaveLength(2);
  });

  it('empieza donde empezaba, y si ya no está, por el primero', () => {
    expect(leida(SEMAFORO, 'ámbar').inicial).toBe('ámbar');
    expect(leida(SEMAFORO, 'violeta').inicial).toBe('rojo');
  });

  it('si no se dice por cuál se empieza, es el primero que tiene dentro', () => {
    const { estados, inicial } = leida('caja\nuno, dentro de caja\ndos, dentro de caja', 'caja');
    expect(estados[0]?.inicial).toBe('uno');
    expect(inicial).toBe('uno');
  });

  it.each([
    ['', /al menos un estado/u],
    ['a, junto a b', /^No entiendo «a, junto a b»/u],
    ['a: b', /^No entiendo/u],
    ['a: x a b: y', /^No entiendo/u],
    ['1a', /^No entiendo/u],
    ['a: 1 a a', /^No entiendo/u],
    ['larguisimamente', /12 letras o menos/u],
    ['a: larguisimamente a a', /12 letras o menos/u],
    ['a\na', /dos estados que se llaman «a»/u],
    ['a, dentro de b', /^En «a» se nombra «b»/u],
    ['a: x a c', /^En «a» se nombra «c»/u],
    ['a, empieza por c', /^En «a» se nombra «c»/u],
    ['a: x a a, x a a', /dos salidas para «x»/u],
    ['a, empieza por b\nb', /«a» no puede empezar por «b»/u],
    ['a, dentro de b\nb, dentro de a', /dentro de sí mismo/u],
    [Array.from({ length: 11 }, (_, i) => `e${i}`).join('\n'), /^Caben 10 estados/u],
    [
      ['a', 'b']
        .map((n) => `${n}: ${Array.from({ length: 13 }, (_, i) => `x${i} a a`).join(', ')}`)
        .join('\n'),
      /^Caben 24 transiciones/u,
    ],
  ])('de «%s» se dice qué hay que corregir', (escrito, error) => {
    const maquina = leerMaquina(escrito, 'a');
    expect('error' in maquina ? maquina.error : '').toMatch(error);
  });
});

describe('los eventos escritos', () => {
  it('se leen como se escriben', () => {
    expect(leerEventos(escribirEventos(['tiempo', 'avería']))).toEqual(['tiempo', 'avería']);
    expect(leerEventos(' tiempo ,, avería\nreparado')).toEqual(['tiempo', 'avería', 'reparado']);
    expect(leerEventos('')).toEqual([]);
  });

  it.each([
    [Array.from({ length: 9 }, () => 'x').join(','), /caben 8 eventos/u],
    ['uno, ¿dos?', /«¿dos\?» no puede ser un evento/u],
    ['larguisimamente', /no puede ser un evento/u],
  ])('de «%s» se dice qué hay que corregir', (escrito, error) => {
    const eventos = leerEventos(escrito);
    expect('error' in eventos ? eventos.error : '').toMatch(error);
  });
});
