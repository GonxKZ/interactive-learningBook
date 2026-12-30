import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelFiltro } from './instrumento.ts';
import { falsosDe, motor, SITIOS_QUE_SE_PRUEBAN } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const DIEZ: Configuracion = { bitsPorClave: 10, sitios: 7, claves: 64, seGuardan: false };
const LIBRE: Configuracion = { bitsPorClave: 8, sitios: 1, claves: 64, seGuardan: true };

const hacer = (configuracion: Configuracion, acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => motor.reducir(estado, accion).estado, motor.iniciar(configuracion));
function hastaElFinal(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    ({ estado } = motor.reducir(estado, accion));
  return estado;
}
const valorDe = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('meter y preguntar', () => {
  it('mete las claves en ocho tandas y hace mil preguntas de cien en cien', () => {
    const final = hastaElFinal(DIEZ);
    expect(final).toMatchObject({ metidas: 64, preguntadas: 1000 });
    const pasos = Array.from({ length: 18 }, (): Accion => ({ tipo: 'seguir' }));
    expect(hacer(DIEZ, pasos)).toEqual(final);
    expect(motor.siguiente(hacer(DIEZ, pasos.slice(1)))).toEqual({ tipo: 'seguir' });
  });

  it('con el doble de claves de las previstas tarda lo mismo, porque las tandas son mayores', () => {
    expect(hastaElFinal({ ...DIEZ, claves: 128 })).toMatchObject({ metidas: 128, preguntadas: 1000 });
    expect(hacer({ ...DIEZ, claves: 128 }, [{ tipo: 'seguir' }]).metidas).toBe(16);
  });

  it('no pregunta hasta que están todas dentro', () => {
    const casi = hacer(
      DIEZ,
      Array.from({ length: 7 }, (): Accion => ({ tipo: 'seguir' })),
    );
    expect(casi).toMatchObject({ metidas: 56, preguntadas: 0 });
    expect(valorDe(casi, 'quizas')).toBe('ninguno todavía');
    expect(valorDe(casi, 'formula')).toBe('sin calcular');
  });

  it('cuenta las que reciben un «quizá»', () => {
    const final = hastaElFinal(DIEZ);
    expect(falsosDe(final)).toHaveLength(8);
    expect(valorDe(final, 'quizas')).toBe('8 de 1000');
    expect(valorDe(final, 'formula')).toBe('0,82 %, una de cada 122');
  });
});

describe('probar con otros sitios', () => {
  it('guarda lo que da cada uno, sin repetirlos', () => {
    const estado = hacer(LIBRE, [
      { tipo: 'poner-sitios', sitios: 5 },
      { tipo: 'poner-sitios', sitios: 6 },
      { tipo: 'poner-sitios', sitios: 5 },
    ]);
    expect(estado).toMatchObject({ metidas: 64, preguntadas: 1000, configuracion: { sitios: 5 } });
    expect(estado.probados).toEqual([5, 6]);
    expect(valorDe(estado, 'prueba-5')).toBe('falla una de cada 46');
    expect(valorDe(estado, 'prueba-4')).toBe('sin probar');
  });

  it('apunta también el de partida cuando acaba de preguntar', () => {
    expect(hastaElFinal(LIBRE).probados).toEqual([1]);
  });

  it('no se sale de los que caben, y lo dice', () => {
    const estado = motor.iniciar(LIBRE);
    for (const sitios of [0, SITIOS_QUE_SE_PRUEBAN + 1, 2.5]) {
      const { estado: despues, sucesos } = motor.reducir(estado, { tipo: 'poner-sitios', sitios });
      expect(despues).toBe(estado);
      expect(sucesos).toEqual([{ tipo: 'no-cabe', sitios }]);
    }
  });

  it('en una escena que no guarda, no hay nada que probar', () => {
    const estado = motor.iniciar(DIEZ);
    expect(motor.piezas(estado).some((id) => id.startsWith('prueba-'))).toBe(false);
    expect(motor.reducir(estado, { tipo: 'poner-sitios', sitios: 3 }).estado).toBe(estado);
  });
});

describe('las preguntas de las escenas', () => {
  const contesta = (id: string): string => {
    const escena = mesaDelFiltro.escenarios.find((una) => una.id === id);
    if (escena?.prediccion?.segun !== 'las-dos-historias' || escena.comparar === undefined)
      return 'no compara';
    const finales = [escena.configuracion, escena.comparar.configuracion].map((suya) => ({
      estado: hastaElFinal(suya),
      terminada: true,
    }));
    const [una, otra] = finales;
    if (una === undefined || otra === undefined) return 'faltan';
    return escena.prediccion.opciones[escena.prediccion.correcta([una, otra])] ?? 'ninguna';
  };

  it('con catorce sitios falla más que con siete', () => {
    expect(contesta('siete-o-catorce')).toBe('El de catorce');
  });

  it('con el doble de claves falla más de diez veces más', () => {
    expect(contesta('se-llena')).toBe('Más de diez veces más');
  });
});

probarMesa(mesaDelFiltro);
