import { expect, it } from 'vitest';
import { mesaDeMaquinas } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/simulacion.ts';
import { letrasDeLaTapa, letrasDelPapelito, turnoDe } from './orden.ts';
import { viajes } from './viajes.ts';

const { motor, escenarios } = mesaDeMaquinas;
const pasos: ReturnType<typeof motor.reducir>[] = [];
const configuracion = escenarios.find(({ id }) => id === 'averia')?.configuracion;
if (configuracion === undefined) throw new Error('No hay escena de la avería');
for (let estado: Estado = motor.iniciar(configuracion); pasos.length < 24;) {
  const accion = motor.siguiente(estado);
  if (accion === null) break;
  const paso = motor.reducir(estado, accion);
  pasos.push(paso);
  ({ estado } = paso);
}
const tras = (paso: number) => {
  const suyo = pasos[paso - 1];
  if (suyo === undefined) throw new Error(`No hay paso ${paso}`);
  return suyo;
};

it('con un cambio a medias, cada caja sabe cuándo le toca', () => {
  const { estado } = tras(3);
  expect(estado.fase.tipo).toBe('cambia');
  expect(['verde', 'funcionando', 'averiado', 'rojo'].map((id) => turnoDe(estado, id))).toEqual([
    { que: 'sale', numero: 1 },
    { que: 'sale', numero: 2 },
    { que: 'entra', numero: 3 },
    null,
  ]);
  expect(turnoDe(tras(4).estado, 'averiado')).toEqual({ que: 'entra', numero: 2 });
  expect(turnoDe(tras(1).estado, 'verde')).toBeNull();
});

it('el papelito va de la cola a la caja, sube y acaba donde manda la transición', () => {
  expect([1, 2, 3, 4].map((paso) => viajes(tras(paso)))).toEqual([
    [{ desde: 'evento-1', hacia: 'estado-verde', que: 'avería' }],
    [{ desde: 'estado-verde', hacia: 'estado-funcionando', que: 'avería' }],
    [{ desde: 'estado-funcionando/transicion-1', hacia: 'estado-averiado', que: 'avería' }],
    [],
  ]);
});

it('lo más largo que habrá en cada papelito y en cada tapa', () => {
  const { maquina } = tras(1).estado;
  // «¿funcionando?».
  expect(letrasDelPapelito(maquina, ['x'])).toBe(13);
  expect(letrasDelPapelito(maquina, ['un evento muy largo'])).toBe(19);
  const juntas = maquina.estados.filter(({ madre }) => madre === 'funcionando');
  // «verde» y «ámbar»; y si se empieza por «rojo», «• rojo».
  expect(letrasDeLaTapa(juntas, null)).toBe(5);
  expect(letrasDeLaTapa(juntas, 'rojo')).toBe(6);
});
