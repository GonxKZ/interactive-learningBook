import { mesaDeLosCuatroModelos } from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/instrumento.ts';
import { DIRECCION, MODELOS } from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/modelos.ts';
import type { Modelo } from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/modelos.ts';
import {
  NOMBRES,
  duenos,
  enC,
  enHexadecimal,
  porQueFalla,
} from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/motor.ts';
import {
  ENTEROS,
  MAXIMO_DE_LINEAS,
  PUNTEROS,
  VARIABLES,
  escribirInstruccion,
  leerPrograma,
} from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/programa.ts';
import type {
  Entero,
  Puntero,
  Variable,
} from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/programa.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLosCuatroModelos>;

/** El programa como un listado impreso, con el último renglón ejecutado señalado. */
function Listado({ estado: { hechas, guion } }: Props) {
  const renglones = [...hechas, ...guion];
  if (renglones.length === 0) return null;
  return (
    <ol className="modelos-listado" aria-label="El programa">
      {renglones.map((instruccion, lugar) => (
        <li
          // El orden es lo único que distingue dos renglones iguales, y no cambia.
          key={`${String(lugar)} ${escribirInstruccion(instruccion)}`}
          data-hecho={lugar < hechas.length ? '' : undefined}
          aria-current={lugar === hechas.length - 1 ? 'step' : undefined}
        >
          <code>{enC(instruccion)}</code>
        </li>
      ))}
    </ol>
  );
}

function Talones({ de }: { readonly de: readonly Variable[] }) {
  if (de.length === 0)
    return (
      <span className="modelos-talon" data-de="nadie">
        de nadie
      </span>
    );
  return de.map((variable) => (
    <span
      key={variable}
      className="modelos-talon"
      data-de={variable}
      data-dudoso={de.length > 1 ? '' : undefined}
    >
      {de.length > 1 ? `¿de ${variable}?` : `de ${variable}`}
    </span>
  ));
}

function Tarjeta({
  modelo,
  nombre,
  ...props
}: Props & { readonly modelo: Modelo; readonly nombre: Puntero | Entero }) {
  const estado = props.estado.modelos[modelo];
  const puntero = PUNTEROS.find((candidato) => candidato === nombre);
  const entero = ENTEROS.find((candidato) => candidato === nombre);
  const valor =
    (puntero === undefined ? undefined : estado.punteros[puntero]) ??
    (entero === undefined ? undefined : estado.enteros[entero]);
  if (valor === undefined) return null;
  // El modelo de direcciones no tiene talones, y en los PNVI los pierden los enteros.
  const conTalon = modelo === 'por-los-enteros' || (modelo !== 'concreto' && puntero !== undefined);
  return (
    <div className="modelos-tarjeta" {...props.pieza(`${modelo}-${nombre}`)}>
      <b>{nombre}</b>
      <span data-valor>{enHexadecimal(valor.direccion)}</span>
      {conTalon && <Talones de={duenos(estado, valor.procedencia)} />}
    </div>
  );
}

function Hoja({ modelo, ...props }: Props & { readonly modelo: Modelo }) {
  const estado = props.estado.modelos[modelo];
  const { falta, memoria, expuestas, paso } = estado;
  return (
    <div
      className="modelos-hoja"
      data-parado={falta === null ? undefined : ''}
      {...props.pieza(`modelo-${modelo}`)}
    >
      <div className="modelos-nombre">{NOMBRES[modelo]}</div>
      <div className="modelos-memoria">
        {VARIABLES.map((variable) => (
          <div
            key={variable}
            className="modelos-casilla"
            data-de={variable}
            {...props.pieza(`${modelo}-${variable}`)}
          >
            <small>{enHexadecimal(DIRECCION[variable])}</small>
            <span>
              {variable} = <b data-valor>{memoria[variable]}</b>
            </span>
          </div>
        ))}
      </div>
      {modelo === 'pnvi-ae-udi' && (
        <div className="modelos-expuestas" {...props.pieza('pnvi-ae-udi-expuestas')}>
          expuestas <b data-valor>{expuestas.length === 0 ? 'ninguna' : expuestas.join(', ')}</b>
        </div>
      )}
      <div className="modelos-tarjetas">
        {[...PUNTEROS, ...ENTEROS].map((nombre) => (
          <Tarjeta key={nombre} {...props} modelo={modelo} nombre={nombre} />
        ))}
      </div>
      <div className="modelos-veredicto">
        {falta === null
          ? 'Definido hasta aquí'
          : `Indefinido desde el renglón ${String(paso)}: ${porQueFalla(falta).replaceAll('`', '')}`}
      </div>
    </div>
  );
}

function Vista(props: Props) {
  return (
    <div className="modelos">
      <Listado {...props} />
      <div className="modelos-hojas">
        {MODELOS.map((modelo) => (
          <Hoja key={modelo} {...props} modelo={modelo} />
        ))}
      </div>
    </div>
  );
}

export default registrarVista(mesaDeLosCuatroModelos, {
  Vista,
  ajustables: mesaDeLosCuatroModelos.escenarios.map(({ id }) => id),
  ajustes: [
    {
      clase: 'texto',
      id: 'programa',
      rotulo: 'El programa',
      ayuda:
        'Un renglón por instrucción. Los punteros son p, q, r y s; los enteros, a, b, c y d. Valen p = &x, p = p + 1, a = p, r = a, a = 4096, c = a ^ b, *p = 11 y lee *p.',
      renglones: MAXIMO_DE_LINEAS,
      leer: ({ programa }) => programa.map(escribirInstruccion).join('\n'),
      poner: (configuracion, valor) => {
        if (valor.trim() === '') return { ...configuracion, programa: [] };
        const leido = leerPrograma(valor);
        return 'error' in leido ? leido : { ...configuracion, programa: leido.instrucciones };
      },
    },
  ],
});
