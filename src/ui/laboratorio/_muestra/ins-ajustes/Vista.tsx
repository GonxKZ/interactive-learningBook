import { registrarVista } from '../../vista.ts';
import type { PropsDeVista } from '../../vista.ts';
import { mesaDeAjustes } from './mesa.ts';
import type { Configuracion } from './mesa.ts';

function Vista({ estado, pieza }: PropsDeVista<typeof mesaDeAjustes>) {
  return (
    <p className="ajustes-cuenta" {...pieza('cuenta')}>
      cuenta <b data-valor>{estado.cuenta}</b>
    </p>
  );
}

export default registrarVista(mesaDeAjustes, {
  Vista,
  ajustables: ['con-pregunta', 'libre'],
  ajustes: [
    {
      clase: 'numero',
      id: 'sumas',
      rotulo: 'Cuántas sumas',
      minimo: 1,
      maximo: 60,
      escribir: (cuantas) => `${cuantas} sumas`,
      leer: ({ sumas }) => sumas,
      poner: (configuracion, sumas) => ({ ...configuracion, sumas }),
    },
    {
      clase: 'elegir',
      id: 'ritmo',
      rotulo: 'Cómo suma',
      opciones: [
        { valor: 'simple', rotulo: 'Lo que está escrito' },
        { valor: 'doble', rotulo: 'El doble cada vez' },
      ],
      leer: ({ ritmo }) => ritmo,
      poner: (configuracion, ritmo): Configuracion => ({
        ...configuracion,
        ritmo: ritmo === 'doble' ? 'doble' : 'simple',
      }),
    },
    {
      clase: 'activar',
      id: 'avisa',
      rotulo: 'Avisa cuando no cabe',
      leer: ({ avisa }) => avisa,
      poner: (configuracion, avisa) => ({ ...configuracion, avisa }),
      disponible: ({ ritmo }) => ritmo === 'doble',
    },
    {
      clase: 'texto',
      id: 'sumandos',
      rotulo: 'Lo que suma',
      renglones: 2,
      leer: ({ sumandos }) => sumandos,
      poner: (configuracion, sumandos) =>
        /^[\d\s]+$/u.test(sumandos)
          ? { ...configuracion, sumandos }
          : { error: 'Solo números separados por espacios.' },
    },
  ],
});
