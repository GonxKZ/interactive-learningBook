import { describe, expect, it } from 'vitest';
import { transcribir } from '../comun/_pruebas/transcribir.ts';
import { escenariosDeOrden } from './escenarios.ts';
import { finalesAlcanzables, finalesImaginables } from './modelo.ts';
import { motorDeOrden } from './motor.ts';
import type { Configuracion } from './tipos.ts';

const PASOS_QUE_SE_COPIAN = 20;

describe.each(escenariosDeOrden)('la escena $id', (escena) => {
  const { historias, texto } = transcribir(motorDeOrden, escena, PASOS_QUE_SE_COPIAN);

  it('acaba una ronda dentro del horizonte', () => {
    expect(historias.every(({ final }) => final.terminada)).toBe(true);
  });

  it('cuenta esto', async () => {
    await expect(texto).toMatchFileSnapshot(`_pruebas/escenas/${escena.id}.txt`);
  });
});

describe('lo que descubre cada escena', () => {
  const enBlanco = (configuracion: Configuracion): readonly string[] => {
    const salen = finalesAlcanzables(configuracion).map((final) => final.join(''));
    return finalesImaginables(configuracion)
      .map((final) => final.join(''))
      .filter((final) => !salen.includes(final));
  };
  const huecos = (id: string): readonly (readonly string[])[] => {
    const escena = escenariosDeOrden.find((una) => una.id === id);
    if (escena === undefined) throw new Error(`No hay ninguna escena «${id}»`);
    return [
      escena.configuracion,
      ...(escena.comparar === undefined ? [] : [escena.comparar.configuracion]),
    ].map(enBlanco);
  };

  it('los finales que se quedan en blanco son los publicados', () => {
    expect(Object.fromEntries(escenariosDeOrden.map(({ id }) => [id, huecos(id)]))).toEqual({
      'los-dos-ven-cero': [[], ['00']],
      'con-una-barrera': [['00'], []],
      'sb-con-valla': [[], ['00']],
      'avisar-con-una-bandera': [['10']],
      'cuatro-que-no-se-ponen-de-acuerdo': [['1010']],
      'coherente-y-aun-asi': [[]],
      libre: [['001', '002', '021', '022', '201', '202', '221']],
    });
  });

  it('la primera no enseña los dos ceros: los tiene que encontrar el lector', () => {
    const [primera] = escenariosDeOrden;
    const { historias } = transcribir(motorDeOrden, primera, 0);
    expect(historias.map(({ final }) => final.estado.conseguidos)).toEqual([[[0, 1]], [[0, 1]]]);
  });
});
