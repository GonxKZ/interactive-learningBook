import { mesaDeLosCuatroModelos } from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/instrumento.ts';
import { MODELOS, ejecutar } from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/modelos.ts';
import type {
  Estado as EstadoDeModelo,
  Modelo,
} from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/modelos.ts';
import {
  NOMBRES,
  duenos,
  enC,
  enHexadecimal,
} from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/motor.ts';
import {
  MAXIMO_DE_LINEAS,
  PUNTEROS,
  VARIABLES,
  escribirInstruccion,
  leerPrograma,
} from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/programa.ts';
import type {
  Entero,
  Instruccion,
  Puntero,
} from '#dominio/instrumentos/ins-cuatro-modelos-de-procedencia/programa.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { ReactNode } from 'react';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLosCuatroModelos>;
type Nombre = Puntero | Entero;

/** El nombre al que esa instrucción le da un valor. Escribir y leer por un puntero no se lo dan a ninguno. */
const asignado = (instruccion: Instruccion | undefined): Nombre | null =>
  instruccion !== undefined && 'en' in instruccion ? instruccion.en : null;

/** Cuántas instrucciones ha dado por buenas un modelo. La de la falta no cuenta. */
const aceptadas = ({ paso, falta }: EstadoDeModelo): number => (falta === null ? paso : paso - 1);

/** Lo que un modelo sabe de un nombre: la dirección, si es lo único que mira, o de quién es. */
function apunte(modelo: Modelo, estado: EstadoDeModelo, nombre: Nombre): string {
  const puntero = PUNTEROS.find((candidato) => candidato === nombre);
  const valor = { ...estado.punteros, ...estado.enteros }[nombre];
  if (valor === undefined) return '';
  if (modelo === 'concreto') return enHexadecimal(valor.direccion);
  if (puntero === undefined && modelo !== 'por-los-enteros') return 'número';
  const suyas = duenos(estado, valor.procedencia);
  if (suyas.length === 0) return 'nadie';
  return suyas.length === 1 ? `de ${suyas.join('')}` : `¿${suyas.join(' o ')}?`;
}

interface PropsDeCasilla extends Props {
  readonly modelo: Modelo;
  readonly lugar: number;
}

/** Lo que cada modelo apunta en un renglón. Si el nombre no ha vuelto a cambiar, es la pieza de ahora. */
function Casilla({ modelo, lugar, estado, pieza }: PropsDeCasilla) {
  const { hechas, modelos } = estado;
  const ahora = modelos[modelo];
  const buenas = aceptadas(ahora);
  if (lugar >= hechas.length || lugar > buenas) return null;
  if (lugar === buenas) return <b className="modelos-falta">no vale</b>;
  const instruccion = hechas[lugar];
  if (instruccion?.clase === 'lee')
    return <b className="modelos-leido">{ejecutar(modelo, hechas.slice(0, lugar + 1)).leido}</b>;
  const nombre = asignado(instruccion);
  if (nombre === null) return 'vale';
  const ultima = hechas.slice(0, buenas).findLastIndex((instruccion) => asignado(instruccion) === nombre);
  if (lugar < ultima)
    return (
      <span className="modelos-antes">
        {apunte(modelo, ejecutar(modelo, hechas.slice(0, lugar + 1)), nombre)}
      </span>
    );
  return (
    <div className="modelos-apunte" {...pieza(`${modelo}-${nombre}`)}>
      <span data-valor>{apunte(modelo, ahora, nombre)}</span>
    </div>
  );
}

function Fila({
  titulo,
  casilla,
  ...marcas
}: {
  readonly titulo: ReactNode;
  readonly casilla: (modelo: Modelo) => ReactNode;
  readonly 'data-hecho'?: '' | undefined;
  readonly 'aria-current'?: 'step' | undefined;
}) {
  return (
    <tr {...marcas}>
      <th scope="row">{titulo}</th>
      {MODELOS.map((modelo) => (
        <td key={modelo}>{casilla(modelo)}</td>
      ))}
    </tr>
  );
}

/**
 * Una hoja de cuentas: el programa a la izquierda y, en cada renglón, lo que apunta cada modelo. Los renglones
 * que faltan ya están, así que la hoja mide lo mismo de principio a fin.
 */
function Vista(props: Props) {
  const { estado, pieza } = props;
  const { hechas, guion, modelos } = estado;
  const renglones = [...hechas, ...guion];
  const seLee = renglones.some(({ clase }) => clase === 'lee');
  return (
    <div className="modelos banco__desliza">
      <table className="modelos-hoja">
        <thead>
          <tr>
            <th scope="col">El programa</th>
            {MODELOS.map((modelo) => {
              const { falta, leido } = modelos[modelo];
              const sigue = falta === null;
              return (
                <th key={modelo} scope="col">
                  <div
                    className="modelos-nombre"
                    data-parado={sigue ? undefined : ''}
                    data-se-lee={seLee ? '' : undefined}
                    {...pieza(`modelo-${modelo}`)}
                  >
                    {NOMBRES[modelo]}
                    <small data-valor>
                      {sigue ? 'vale' : 'no vale'}
                      {sigue && leido !== null && <span className="modelos-lee">lee {leido}</span>}
                    </small>
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {renglones.length === 0 && (
            <tr>
              <th scope="row" colSpan={5}>
                Aquí irá el programa que escribas
              </th>
            </tr>
          )}
          {renglones.map((instruccion, lugar) => (
            <Fila
              // El orden es lo único que distingue dos renglones iguales, y no cambia.
              key={`${String(lugar)} ${escribirInstruccion(instruccion)}`}
              data-hecho={lugar < hechas.length ? '' : undefined}
              aria-current={lugar === hechas.length - 1 ? 'step' : undefined}
              titulo={
                <>
                  <code className="modelos-corto">{escribirInstruccion(instruccion)}</code>
                  <code className="modelos-en-c">{enC(instruccion)}</code>
                </>
              }
              casilla={(modelo) => <Casilla {...props} modelo={modelo} lugar={lugar} />}
            />
          ))}
        </tbody>
        <tfoot>
          {VARIABLES.map((variable) => (
            <Fila
              key={variable}
              titulo={
                <>
                  <code>{variable}</code> guarda
                </>
              }
              casilla={(modelo) => (
                <div className="modelos-apunte" {...pieza(`${modelo}-${variable}`)}>
                  <span data-valor>{modelos[modelo].memoria[variable]}</span>
                </div>
              )}
            />
          ))}
          <Fila
            titulo="expuestas"
            casilla={(modelo) =>
              modelo === 'pnvi-ae-udi' && (
                <div className="modelos-apunte" {...pieza('pnvi-ae-udi-expuestas')}>
                  <span data-valor>
                    {modelos[modelo].expuestas.length === 0
                      ? 'ninguna'
                      : modelos[modelo].expuestas.join(', ')}
                  </span>
                </div>
              )
            }
          />
        </tfoot>
      </table>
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
        'Un renglón por instrucción. Los punteros son `p`, `q`, `r` y `s`, y los enteros, `a`, `b`, `c` y `d`. Vale escribir `p = &x`, `p = p + 1`, `a = p`, `r = a`, `a = 0x1000`, `c = a ^ b`, `*p = 11` y `lee *p`.',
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
