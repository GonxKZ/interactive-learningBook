import { describe, expect, it } from 'vitest';
import { mesaDeCuenta } from '#aplicacion/laboratorio/_pruebas/cuenta.ts';
import type { MesaDeCuenta } from '#aplicacion/laboratorio/_pruebas/cuenta.ts';
import { leerDatos } from './cliente.ts';
import { situar } from './pagina.ts';
import { jsonIncrustado, opcionesDe, respuestasDe } from './preparar.ts';
import { registrarVista } from './vista.ts';

const vistaDe = (mesa: MesaDeCuenta) => registrarVista(mesa, { Vista: () => null });

describe('lo que se decide al construir', () => {
  it('contesta la pregunta de cada escena citada', () => {
    const respuestas = respuestasDe(vistaDe(mesaDeCuenta), ['dos-hilos', 'mas-hilos']);
    expect(respuestas).toEqual({
      'mas-hilos': {
        opcion: 1,
        explicacion: 'Con dos hilos la cuenta acaba en 4, y con tres, en 6.',
      },
    });
    expect(respuestasDe(vistaDe(mesaDeCuenta), ['dos-hilos'])).toEqual({});
  });

  it('se detiene si una pregunta no tiene respuesta', () => {
    const [, , masHilos] = mesaDeCuenta.escenarios;
    if (masHilos === undefined) throw new Error('Falta la escena');
    const corta = { ...mesaDeCuenta, escenarios: [{ ...masHilos, horizonte: 1 }] } as const;
    expect(() => respuestasDe(vistaDe(corta), ['mas-hilos'])).toThrow(
      'La pregunta de «lab01/cuenta» no tiene respuesta.',
    );
  });

  it('busca las opciones de cada historia de las escenas citadas', () => {
    const vista = vistaDe(mesaDeCuenta);
    const escenas = mesaDeCuenta.escenarios.map(({ id }) => id);
    const opciones = opcionesDe(vista, escenas);
    expect(Object.keys(opciones)).toEqual(escenas);
    expect(opciones['mas-hilos']).toHaveLength(2);
    expect(Object.keys(opcionesDe(vista, ['mas-hilos']))).toEqual(['mas-hilos']);
  });

  it('llega al navegador como se escribió, aunque un texto lleve una etiqueta', () => {
    const datos = {
      escenas: ['una'],
      respuestas: { una: { opcion: 0, explicacion: 'Cierra </script>.' } },
      opciones: { una: [['Escribe un <b>'], []] },
    };
    const escrito = jsonIncrustado(datos);
    expect(escrito).not.toContain('</script>');
    expect(leerDatos(escrito)).toEqual(datos);
  });

  it('no acepta otra cosa', () => {
    expect(() => leerDatos('[]')).toThrow('no tienen la forma esperada');
    expect(() => leerDatos('null')).toThrow('no tienen la forma esperada');
    expect(() => leerDatos('{"escenas":[],"respuestas":{}}')).toThrow('no tienen la forma esperada');
    expect(
      leerDatos(
        '{"escenas":["a",3],"respuestas":{"a":{"opcion":"0"},"b":null},"opciones":{"a":[["x",1],2],"b":0}}',
      ),
    ).toEqual({ escenas: ['a'], respuestas: {}, opciones: { a: [['x'], []], b: [] } });
  });
});

describe('las simulaciones de una página', () => {
  it('llevan cada una su prefijo; la hoja común, solo la primera, y la suya, la primera de cada mesa', () => {
    const pagina = {};
    const hojas = (comun: boolean, suya: boolean) => ({ hojaComun: comun, hojaSuya: suya });
    expect(situar(pagina, 'ins-turno')).toEqual({ prefijo: 'banco-1-', ...hojas(true, true) });
    expect(situar(pagina, 'ins-turno')).toEqual({ prefijo: 'banco-2-', ...hojas(false, false) });
    expect(situar(pagina, 'lab01/cuenta')).toEqual({ prefijo: 'banco-3-', ...hojas(false, true) });
    expect(situar({}, 'ins-turno')).toEqual({ prefijo: 'banco-1-', ...hojas(true, true) });
  });
});
