/**
 * Pinta cada mesa y cada instrumento igual que al construir el sitio, en todas sus escenas y con todas las
 * opciones de cada mando. Los textos de los mandos están en la vista y llevan marcas. Si una está mal puesta,
 * los tipos no lo ven y la página no se construye.
 */
import { isDeepStrictEqual } from 'node:util';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import { Banco } from '#ui/laboratorio/Banco.tsx';
import { Fotogramas } from '#ui/laboratorio/Fotogramas.tsx';
import { opcionesDe, respuestasDe } from '#ui/laboratorio/preparar.ts';
import { registro } from '#ui/laboratorio/registro.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, VistaRegistrada } from '#ui/laboratorio/vista.ts';
import { cargarVista } from '#ui/laboratorio/vistas.ts';
import { sePrueba } from './afectadas.ts';

/** Dibuja muchos estados, y con la máquina ocupada tarda. El plazo solo está para que algo colgado acabe. */
const PLAZO = 300_000;
const MUCHOS = 32;

const mesas: readonly IdMotor[] = [
  ...[...registro.laboratorios.values()].flatMap((laboratorio) => [...laboratorio.mesas.keys()]),
  ...registro.instrumentos.keys(),
];

/** Las configuraciones a las que se llega moviendo un solo mando. Lo que se escribe se deja como está. */
function moviendo<Configuracion>(
  ajuste: Ajuste<Configuracion>,
  configuracion: Configuracion,
): readonly Configuracion[] {
  switch (ajuste.clase) {
    case 'elegir':
      return ajuste.opciones.map(({ valor }) => ajuste.poner(configuracion, valor));
    case 'numero': {
      const { minimo, maximo, salto = 1 } = ajuste;
      const cuantos = Math.floor((maximo - minimo) / salto) + 1;
      // Un mando con cientos de valores escribe números. De esos basta con los de los extremos.
      const valores =
        cuantos > MUCHOS ? [minimo, maximo] : Array.from({ length: cuantos }, (_, i) => minimo + i * salto);
      return valores.map((valor) => ajuste.poner(configuracion, valor));
    }
    case 'activar':
      return [false, true].map((valor) => ajuste.poner(configuracion, valor));
    case 'texto':
      return [configuracion];
  }
}

/** Cada una, una vez: todos los mandos pasan también por la opción que ya estaba puesta. */
const sinRepetir = <Configuracion,>(todas: readonly Configuracion[]): readonly Configuracion[] =>
  todas.filter((una, i) => todas.findIndex((otra) => isDeepStrictEqual(una, otra)) === i);

function pintar(registrada: VistaRegistrada, escena: string): string {
  const respuestas = respuestasDe(registrada, [escena]);
  return renderToStaticMarkup(
    <>
      <Banco
        registrada={registrada}
        escena={escena}
        escenas={[escena]}
        respuestas={respuestas}
        opciones={opcionesDe(registrada, [escena])}
      />
      <Fotogramas registrada={registrada} escena={escena} respuesta={respuestas[escena] ?? null} />
    </>,
  );
}

/** La misma vista con una sola escena, los mandos a la vista y otra configuración. La pregunta era de la otra. */
const conOtraConfiguracion = ({ usar }: VistaRegistrada): readonly (readonly [string, VistaRegistrada])[] =>
  usar((mesa, dibujo) =>
    mesa.escenarios.flatMap(({ prediccion: _, ...escena }) =>
      sinRepetir((dibujo.ajustes ?? []).flatMap((ajuste) => moviendo(ajuste, escena.configuracion))).map(
        (configuracion) =>
          [
            escena.id,
            registrarVista(
              { ...mesa, escenarios: [{ ...escena, configuracion }] },
              { ...dibujo, ajustables: [escena.id] },
            ),
          ] as const,
      ),
    ),
  );

describe('se pinta sin una marca mal puesta', () => {
  it.for(mesas)('%s', { timeout: PLAZO }, async (id, { skip }) => {
    if (!sePrueba(id)) return skip('No puede notar lo que se muta');
    const vista = await cargarVista(id);
    if (vista === null) return skip('Todavía no tiene dibujo');
    const escenas = vista.usar(({ escenarios }) => escenarios.map((escena) => escena.id));
    for (const escena of escenas) expect(pintar(vista, escena)).not.toBe('');
    for (const [escena, otra] of conOtraConfiguracion(vista)) expect(pintar(otra, escena)).not.toBe('');
  });
});
