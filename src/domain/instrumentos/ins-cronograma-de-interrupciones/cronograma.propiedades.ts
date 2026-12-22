import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { cerradas, iniciar, laQueToca, reducir } from './cronograma.ts';
import type { Configuracion, Estado, Tramo } from './cronograma.ts';
import { configuracion } from './_pruebas/arbitrarias.ts';
import { unidadAUnidad } from './_pruebas/unidad-a-unidad.ts';

const HASTA = 120;

function correrHasta(partida: Configuracion): Estado {
  let estado = iniciar(partida);
  for (;;) {
    const { estado: tras, sucesos } = reducir(estado, { tipo: 'seguir' });
    if (tras.ahora >= HASTA || sucesos[0]?.tipo === 'nada-que-hacer')
      return tras.ahora >= HASTA ? estado : tras;
    estado = tras;
  }
}

const letra = ({ hace, fuente }: Tramo): string => {
  if (hace === 'programa') return 'P';
  if (hace === 'cerrado') return 'C';
  return hace === 'manejador' ? String(fuente) : hace;
};

test.prop([configuracion])('da lo mismo que contar unidad a unidad', (partida) => {
  const estado = correrHasta(partida);
  const { cinta } = unidadAUnidad(partida, estado.ahora);
  expect(
    estado.diario.flatMap((tramo) => Array.from({ length: tramo.hasta - tramo.desde }, () => letra(tramo))),
  ).toEqual(cinta);
});

test.prop([configuracion])('pierde los mismos avisos que contando unidad a unidad', (partida) => {
  const estado = correrHasta(partida);
  expect(estado.fuentes.map(({ perdidas }) => perdidas)).toEqual(
    unidadAUnidad(partida, estado.ahora + 1).perdidas,
  );
});

test.prop([configuracion])(
  'cada manejador entra apilando o encadenado, y sin ahorros siempre apilando',
  (partida) => {
    const { apilados, fuentes, fase } = correrHasta(partida);
    const empezados = fuentes.reduce((suma, { atendidas }) => suma + atendidas, 0);
    const enPuertas = fase.tipo === 'apila' ? 1 : 0;
    if (partida.ahorra) expect(apilados).toBeLessThanOrEqual(empezados + enPuertas);
    else expect(apilados).toBe(empezados + enPuertas);
  },
);

test.prop([configuracion])(
  'con las interrupciones abiertas, nadie que pueda entrar se queda esperando',
  (partida) => {
    let estado = iniciar(partida);
    for (let paso = 0; paso < 60; paso++) {
      ({ estado } = reducir(estado, { tipo: 'seguir' }));
      if (estado.fase.tipo === 'corre' && !cerradas(estado)) expect(laQueToca(estado)).toBeNull();
    }
  },
);
