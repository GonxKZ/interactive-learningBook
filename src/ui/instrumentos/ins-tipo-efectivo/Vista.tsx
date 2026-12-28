import { mesaDelTipoEfectivo } from '#dominio/instrumentos/ins-tipo-efectivo/instrumento.ts';
import { VISTAS, acceder } from '#dominio/instrumentos/ins-tipo-efectivo/memoria.ts';
import type { Operacion, Sitio, Vista as Tipo } from '#dominio/instrumentos/ins-tipo-efectivo/memoria.ts';
import { sentenciaDe } from '#dominio/instrumentos/ins-tipo-efectivo/motor.ts';
import { EN_C } from '#dominio/instrumentos/ins-tipo-efectivo/tipos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { ReactNode } from 'react';
import './vista.css';

type Props = PropsDeVista<typeof mesaDelTipoEfectivo>;

/** Lo que se escribe con cada tipo al tocar su casilla. */
const MUESTRAS: Readonly<Record<Tipo, { readonly valor: number; readonly rotulo: ReactNode }>> = {
  int: { valor: 7, rotulo: '7' },
  unsigned: {
    valor: 0x3f800000,
    rotulo: (
      <>
        0x3f80
        <wbr />
        0000
      </>
    ),
  },
  float: { valor: 2.5, rotulo: '2.5f' },
  'unsigned-char': { valor: 255, rotulo: '0xff' },
};

const nombreDelSitio = (sitio: Sitio): string =>
  sitio.clase === 'pedido'
    ? 'malloc(4)'
    : `${EN_C[sitio.tipo]} n${sitio.tipo === 'unsigned-char' ? '[4]' : ''};`;

function Objeto({ estado: { memoria }, pieza, relacion }: Props) {
  return (
    <div className="efectivo-objeto">
      <div className="efectivo-tira" {...pieza('sitio')}>
        <div className="efectivo-nombre">{nombreDelSitio(memoria.sitio)}</div>
        <div className="efectivo-bytes">
          {memoria.bytes.map((byte, lugar) => {
            const id = `byte-${String(lugar)}`;
            return (
              <span
                key={id}
                className="efectivo-byte"
                data-vacio={byte === null ? '' : undefined}
                {...pieza(id)}
              >
                {byte === null ? '··' : byte.toString(16).padStart(2, '0')}
              </span>
            );
          })}
        </div>
      </div>
      <span className="efectivo-hilo" {...relacion('tipo-efectivo', 'sitio')} />
      <div className="efectivo-etiqueta" {...pieza('tipo-efectivo')}>
        tipo efectivo
        <b data-valor>{memoria.efectivo === null ? 'ninguno' : EN_C[memoria.efectivo]}</b>
      </div>
    </div>
  );
}

/** Lo que la tabla dice con el sitio de cada casilla, para quien la escucha. */
const Dicho = ({ children }: { readonly children: string }) => (
  <span className="efectivo-dicho">{children}</span>
);

/** Un renglón por tipo. Se toca el valor para leerlo así, y lo que hay a su derecha para escribirlo. */
function Accesos({ estado: { memoria }, actuar, medio }: Props) {
  const enPantalla = medio === 'pantalla';
  const casilla = (operacion: Operacion, contenido: ReactNode) =>
    enPantalla ? (
      <button
        type="button"
        className="efectivo-casilla"
        disabled={actuar === null}
        onClick={() => actuar?.(operacion)}
      >
        {contenido}
      </button>
    ) : (
      contenido
    );
  return (
    <table className="efectivo-tabla">
      <thead>
        <tr>
          <th scope="col">Tipo</th>
          <th scope="col">Leer</th>
          {enPantalla && <th scope="col">Escribir</th>}
          {enPantalla && <th scope="col">memcpy</th>}
        </tr>
      </thead>
      <tbody>
        {VISTAS.map((tipo) => {
          const acceso = acceder(memoria, { clase: 'leer', como: tipo }).accesos.at(-1);
          const permitido = acceso?.permiso.permitido === true;
          const veredicto = permitido ? 'permitido' : 'indefinido';
          const leido = acceso?.leido ?? 'sin valor';
          const { valor, rotulo } = MUESTRAS[tipo];
          const nombre = EN_C[tipo];
          return (
            <tr key={tipo} data-permitido={permitido ? '' : undefined}>
              <th scope="row">
                <code>{nombre}</code>
              </th>
              <td className="efectivo-leer">
                {casilla(
                  { clase: 'leer', como: tipo },
                  <>
                    {enPantalla && <Dicho>{`Leer como ${nombre}: `}</Dicho>}
                    <span className="efectivo-leido">{leido} </span>
                    <small>{veredicto}</small>
                  </>,
                )}
              </td>
              {enPantalla && (
                <td>
                  {casilla(
                    { clase: 'escribir', como: tipo, valor },
                    <span>
                      <Dicho>{'Escribir '}</Dicho>
                      {rotulo}
                      <Dicho>{` como ${nombre}`}</Dicho>
                    </span>,
                  )}
                </td>
              )}
              {enPantalla && (
                <td>
                  {casilla(
                    { clase: 'copiar', desde: tipo, valor },
                    <span>
                      <Dicho>{`Copiar con memcpy un ${nombre} que vale `}</Dicho>
                      {rotulo}
                    </span>,
                  )}
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const SE_SUBE = { role: 'group', tabIndex: 0, 'aria-label': 'Los accesos, del primero al último' };

/**
 * Los accesos ya hechos, en un rollo de papel que mide siempre lo mismo. Se coloca de abajo arriba para que
 * se vea el último sin mover nada. Por los de antes se sube.
 */
function Historia({ estado: { memoria }, pieza, medio }: Props) {
  return (
    <div className="efectivo-rollo" {...(medio === 'pantalla' ? SE_SUBE : {})}>
      <div className="efectivo-historia">
        {memoria.accesos.length === 0 && <span className="efectivo-vacio">Ningún acceso todavía</span>}
        {memoria.accesos.map(({ operacion, permiso }, lugar) => {
          const id = `acceso-${String(lugar)}`;
          return (
            <div
              key={id}
              className="efectivo-acceso"
              data-prohibido={permiso.permitido ? undefined : ''}
              {...pieza(id)}
            >
              <code>{sentenciaDe(operacion, memoria.sitio)}</code>
              <span>{permiso.permitido ? 'permitido' : 'indefinido'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Vista(props: Props) {
  return (
    <div className="efectivo banco__desliza">
      <Objeto {...props} />
      <Accesos {...props} />
      <Historia {...props} />
    </div>
  );
}

const PEDIDO = 'pedido';

function sitioDe(valor: string): Sitio {
  const tipo = VISTAS.find((candidato) => candidato === valor);
  return tipo === undefined ? { clase: 'pedido' } : { clase: 'declarado', tipo };
}

export default registrarVista(mesaDelTipoEfectivo, {
  Vista,
  altoFijo: true,
  ajustes: [
    {
      clase: 'elegir',
      id: 'sitio',
      rotulo: 'De dónde sale la memoria',
      ayuda: 'Una variable nace con su tipo y no lo cambia. Lo que da `malloc` llega sin ninguno.',
      opciones: [
        { valor: PEDIDO, rotulo: '`malloc(4)`' },
        ...VISTAS.map((tipo) => ({
          valor: tipo,
          rotulo: `\`${nombreDelSitio({ clase: 'declarado', tipo })}\``,
        })),
      ],
      leer: ({ sitio }) => (sitio.clase === 'pedido' ? PEDIDO : sitio.tipo),
      poner: (configuracion, valor) => ({ ...configuracion, sitio: sitioDe(valor) }),
    },
  ],
});
