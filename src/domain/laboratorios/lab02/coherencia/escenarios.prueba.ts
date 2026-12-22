import { describe, expect, it } from 'vitest';
import { transcribir } from '../comun/_pruebas/transcribir.ts';
import { escenariosDeCoherencia } from './escenarios.ts';
import { motorDeCoherencia } from './motor.ts';
import type { Cuentas } from './tipos.ts';

const PASOS_QUE_SE_COPIAN = 40;

describe.each(escenariosDeCoherencia)('la escena $id', (escena) => {
  const { historias, texto } = transcribir(motorDeCoherencia, escena, PASOS_QUE_SE_COPIAN);

  it('termina dentro del horizonte', () => {
    expect(historias.every(({ final }) => final.terminada)).toBe(true);
  });

  it('cuenta esto', async () => {
    await expect(texto).toMatchFileSnapshot(`_pruebas/escenas/${escena.id}.txt`);
  });
});

describe('lo que descubre cada escena', () => {
  const cuentas = (id: string): readonly Cuentas[] => {
    const escena = escenariosDeCoherencia.find((una) => una.id === id);
    if (escena === undefined) throw new Error(`No hay ninguna escena «${id}»`);
    return transcribir(motorDeCoherencia, escena, 0).historias.map(
      ({ final }) => final.estado.sistema.cuentas,
    );
  };

  it('dos lectores: la línea sale de la memoria una vez para cada uno', () => {
    expect(cuentas('dos-lectores')).toMatchObject([{ peticiones: 2, deLaMemoria: 2, invalidadas: 0 }]);
  });

  it('el estado E quita la mitad de las peticiones', () => {
    expect(cuentas('sin-avisar-a-nadie')).toMatchObject([
      { peticiones: 8, calladas: 0 },
      { peticiones: 4, calladas: 4 },
    ]);
  });

  it('en la misma línea, cada suma es un viaje; en dos, solo la primera de cada núcleo', () => {
    expect(cuentas('dos-contadores-una-linea')).toMatchObject([{ peticiones: 8, falsas: 6, invalidadas: 7 }]);
    expect(cuentas('dos-contadores-dos-lineas')).toMatchObject([
      { peticiones: 2, falsas: 0, invalidadas: 0 },
    ]);
    expect(cuentas('falso-compartir-mesi')).toMatchObject([
      { peticiones: 12, falsas: 10, invalidadas: 11 },
      { peticiones: 2, falsas: 0, invalidadas: 0 },
    ]);
  });

  it('con el estado O, la memoria no recibe nada y siempre contesta el mismo', () => {
    expect(cuentas('el-que-tiene-el-dato')).toMatchObject([
      { aLaMemoria: 2, entreCaches: 2, deLaMemoria: 6 },
      { aLaMemoria: 0, entreCaches: 6, deLaMemoria: 1 },
    ]);
  });

  it('el directorio cambia búsquedas por mensajes', () => {
    expect(cuentas('muchos-nucleos')).toMatchObject([
      { busquedas: 18, mensajes: 12 },
      { busquedas: 3, mensajes: 18 },
    ]);
  });
});
