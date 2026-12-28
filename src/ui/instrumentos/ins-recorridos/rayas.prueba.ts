import { expect, test } from 'vitest';
import { mesaDelRecorrido } from '#dominio/instrumentos/ins-recorridos/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-recorridos/motor.ts';
import { WIKI } from '#dominio/instrumentos/ins-recorridos/wiki.ts';
import { bajadas, HORAS, rayasDe, saltoDe } from './rayas.ts';

const { motor } = mesaDelRecorrido;

/** El estado después de unos cuantos pasos, siguiendo siempre el primer enlace. */
function tras(pasos: number): Estado {
  let estado = motor.iniciar({ enlaces: WIKI, empieza: 'inicio' });
  for (let paso = 0; paso < pasos; paso++) {
    const accion = motor.siguiente(estado);
    if (accion !== null) ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const loUltimo = (estado: Estado) => {
  const mirado = estado.mirados.at(-1);
  return mirado === undefined ? null : saltoDe(estado, mirado);
};

test('una raya va del centro de su hora de entrada al de la de salida, y si sigue abierta, hasta ahora', () => {
  expect(HORAS).toBe(16);
  // Se han abierto inicio, café, grano y molino, y solo se ha cerrado molino.
  const [inicio, , , molino, agua] = rayasDe(tras(6));
  expect(inicio).toEqual({ pagina: 'inicio', entra: 0.5, llega: 5, abierta: true });
  expect(molino).toEqual({ pagina: 'molino', entra: 3.5, llega: 4.5, abierta: false });
  expect(agua).toMatchObject({ pagina: 'agua', entra: null, abierta: false });
});

test('de la raya de quien enlaza baja una línea a la de cada página nueva', () => {
  expect(bajadas(tras(1))).toEqual([]);
  expect(bajadas(tras(4))).toEqual(['M1.5 0.5V1.5', 'M2.5 1.5V2.5', 'M3.5 2.5V3.5']);
});

test('hacia atrás se sube a una raya abierta', () => {
  expect(loUltimo(tras(5))).toEqual({ traza: 'M4 3.5V1.5', x: 4, y: 1.5, mira: 'arriba' });
});

test('hacia delante y de lado se retrocede hasta donde acaba una raya cerrada', () => {
  // Paso 8: de café a molino, que se cerró en la 5. Se mira entre la 6 y la 7.
  expect(loUltimo(tras(8))).toEqual({ traza: 'M6 1.5V3.5H4.5', x: 4.5, y: 3.5, mira: 'izquierda' });
});

test('el enlace del árbol no salta: su página empieza justo ahí', () => {
  expect(loUltimo(tras(4))).toBeNull();
});
