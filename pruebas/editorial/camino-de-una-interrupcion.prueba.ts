import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-camino-de-una-interrupcion/lamina.ts';
import {
  atender,
  avisar,
  EN_CALMA,
  entrar,
  HISTORIAS,
  laQueToca,
  montaje,
  NUMERO,
  salir,
} from '#contenido/laminas/lam-camino-de-una-interrupcion/montaje.ts';
import type { EstadoDelCamino } from '#contenido/laminas/lam-camino-de-una-interrupcion/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const cerrada: EstadoDelCamino = { ...EN_CALMA, primask: 1 };
const conLetra = entrar(avisar(EN_CALMA, 'letra'));
const conBoton = entrar(avisar(EN_CALMA, 'boton'));
const anidados = entrar(avisar(conBoton, 'letra'));

const solido = (estado: EstadoDelCamino, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
const nombres = (estado: EstadoDelCamino): readonly string[] => montaje(estado).solidos.map(({ id }) => id);
const historia = (id: string): readonly EstadoDelCamino[] => HISTORIAS[id] ?? [];

describe('el camino de un aviso', () => {
  it('avisar dos veces deja lo mismo que avisar una', () => {
    const una = avisar(cerrada, 'letra');
    expect(avisar(una, 'letra')).toEqual(una);
  });

  it('con la puerta cerrada no entra nadie, y el aviso se queda apuntado', () => {
    const espera = avisar(cerrada, 'letra');
    expect(laQueToca(espera)).toBeNull();
    expect(entrar(espera)).toBe(espera);
    expect(entrar({ ...espera, primask: 0 }).activas).toEqual(['letra']);
  });

  it('la letra interrumpe al botón, y el botón a la letra no', () => {
    expect(anidados).toMatchObject({ activas: ['boton', 'letra'], marcos: 2, pendientes: [] });
    expect(entrar(avisar(conLetra, 'boton'))).toMatchObject({
      activas: ['letra'],
      marcos: 1,
      pendientes: ['boton'],
    });
  });

  it('si esperan las dos, va antes la letra', () => {
    expect(laQueToca(avisar(avisar(EN_CALMA, 'boton'), 'letra'))).toBe('letra');
  });

  it('al salir saca el marco si no espera nadie', () => {
    expect(salir(atender(conLetra))).toEqual(EN_CALMA);
    expect(salir(atender(anidados))).toMatchObject({ activas: ['boton'], marcos: 1 });
  });

  it('al salir encadena con quien espera, sin tocar la pila', () => {
    const espera = atender(avisar(conLetra, 'boton'));
    expect(salir(espera)).toMatchObject({ activas: ['boton'], marcos: 1, pendientes: [] });
  });

  it('si el manejador no baja la bandera, vuelve a entrar una y otra vez', () => {
    expect(salir(conBoton)).toEqual(conBoton);
  });

  it('sin manejador en marcha no hay nada que atender ni de dónde salir', () => {
    expect(atender(EN_CALMA)).toBe(EN_CALMA);
    expect(salir(EN_CALMA)).toBe(EN_CALMA);
  });
});

describe('las historias', () => {
  it('son los recorridos de la lámina, paso a paso', () => {
    expect(Object.entries(HISTORIAS).map(([id, estados]) => [id, estados.length])).toEqual(
      lamina.recorridos.map(({ id, pasos }) => [id, pasos.length]),
    );
  });

  it('hay dos marcos solo cuando se interrumpe a un manejador', () => {
    const maximo = (id: string) => Math.max(...historia(id).map(({ marcos }) => marcos));
    expect(Object.keys(HISTORIAS).map(maximo)).toEqual([1, 2, 1, 1]);
  });

  it.each(['una-sola', 'otra-mas-urgente', 'dos-seguidas'])('«%s» acaba como empezó', (id) => {
    expect(historia(id).at(-1)).toEqual(EN_CALMA);
  });

  it('con la puerta cerrada, la letra espera a que se abra', () => {
    expect(historia('puerta-cerrada').map(({ activas }) => activas.length)).toEqual([0, 0, 0, 0, 0, 1]);
  });
});

describe('el montaje', () => {
  it('con un marco en la pila tiene un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = new Set(montaje(conLetra).solidos.map(({ pieza }) => pieza));
    expect(montadas).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('no repite nombres', () => {
    expect(new Set(nombres(anidados)).size).toBe(nombres(anidados).length);
  });

  it('entre estados solo aparecen y desaparecen las palabras de la pila', () => {
    const fijas = (estado: EstadoDelCamino) => nombres(estado).filter((id) => !/^marco-\d/u.test(id));
    for (const estados of Object.values(HISTORIAS))
      for (const estado of estados) expect(fijas(estado)).toEqual(nombres(EN_CALMA));
    expect(nombres(conLetra).length - nombres(EN_CALMA).length).toBe(8);
    expect(nombres(anidados).length - nombres(EN_CALMA).length).toBe(16);
  });

  it('enciende la casilla del número de cada interrupción', () => {
    const encendidas = (estado: EstadoDelCamino) =>
      [...(solido(estado, 'pendientes')?.copias?.luces ?? [])].flatMap((luz, i) => (luz === 255 ? [i] : []));
    // En cada fila de 32, la de más a la izquierda es la 31.
    const lugar = (numero: number) => Math.floor(numero / 32) * 32 + 31 - (numero % 32);
    expect(encendidas(EN_CALMA)).toEqual([]);
    expect(encendidas(avisar(EN_CALMA, 'boton'))).toEqual([lugar(NUMERO.boton)]);
    expect(encendidas(avisar(EN_CALMA, 'letra'))).toEqual([lugar(NUMERO.letra)]);
  });

  it('pone encima de la mesa la hoja que corre, y solo a esa le da luz', () => {
    const conLuz = (estado: EstadoDelCamino) =>
      montaje(estado).solidos.flatMap(({ id, luz }) =>
        id.startsWith('hoja-') && (luz ?? 0) > 0 ? [id] : [],
      );
    expect(conLuz(EN_CALMA)).toEqual(['hoja-programa']);
    expect(conLuz(conBoton)).toEqual(['hoja-boton']);
    expect(conLuz(anidados)).toEqual(['hoja-letra']);
    const altura = (id: string) => solido(anidados, id)?.en[1] ?? 0;
    expect(altura('hoja-letra')).toBeGreaterThan(altura('hoja-boton'));
    expect(altura('hoja-boton')).toBeGreaterThan(altura('hoja-programa'));
  });

  it('escribe en LR el número con el que se vuelve', () => {
    const enLr = (estado: EstadoDelCamino) => solido(estado, 'etiqueta-de-lr')?.impresos?.[0]?.texto;
    expect([EN_CALMA, conBoton, anidados].map(enLr)).toEqual(['LR', '0xFFFFFFF9', '0xFFFFFFF1']);
  });

  it('levanta la puerta cuando PRIMASK vale 1', () => {
    expect(solido(cerrada, 'puerta')?.en[1]).toBeGreaterThan(solido(EN_CALMA, 'puerta')?.en[1] ?? 0);
  });

  it('la petición llega a la mesa solo si puede entrar', () => {
    const luz = (estado: EstadoDelCamino) => solido(estado, 'peticion')?.luz;
    expect(luz(avisar(EN_CALMA, 'letra'))).toBe(1);
    expect(luz(avisar(cerrada, 'letra'))).toBe(0);
    expect(luz(avisar(conLetra, 'boton'))).toBe(0);
  });

  it('apila xPSR abajo y R0 arriba', () => {
    const alturas = montaje(anidados).solidos.filter(({ id }) => /^marco-\d/u.test(id));
    expect(alturas.map(({ en }) => en[1])).toEqual([...alturas.map(({ en }) => en[1])].sort((a, b) => a - b));
    expect(alturas.at(0)?.pieza).toBe('marco-xpsr');
    expect(alturas.at(-1)?.pieza).toBe('marco-r0');
  });
});
