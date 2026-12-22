import { mesaDelTipoEfectivo } from '#dominio/instrumentos/ins-tipo-efectivo/instrumento.ts';
import { VISTAS, acceder } from '#dominio/instrumentos/ins-tipo-efectivo/memoria.ts';
import type { Operacion, Sitio, Vista as Tipo } from '#dominio/instrumentos/ins-tipo-efectivo/memoria.ts';
import { sentenciaDe } from '#dominio/instrumentos/ins-tipo-efectivo/motor.ts';
import { EN_C } from '#dominio/instrumentos/ins-tipo-efectivo/tipos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import './vista.css';

type Props = PropsDeVista<typeof mesaDelTipoEfectivo>;

/** Lo que se escribe con cada tipo al pulsar su botón: el valor del motor y cómo se lee en C. */
const MUESTRAS: Readonly<Record<Tipo, { readonly valor: number; readonly rotulo: string }>> = {
  int: { valor: 7, rotulo: '7' },
  unsigned: { valor: 0x3f800000, rotulo: '0x3f800000' },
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

function Accesos({ estado: { memoria }, actuar, medio }: Props) {
  const boton = (operacion: Operacion, rotulo: string, nombre: string) => (
    <button
      type="button"
      className="efectivo-boton"
      disabled={actuar === null}
      aria-label={nombre}
      onClick={() => actuar?.(operacion)}
    >
      {rotulo}
    </button>
  );
  return (
    <table className="efectivo-tabla">
      <caption>Si ahora se leyera con cada tipo</caption>
      <thead>
        <tr>
          <th scope="col">Tipo</th>
          <th scope="col">Se leería</th>
          <th scope="col">En C</th>
          {medio === 'pantalla' && <th scope="col">Hazlo</th>}
        </tr>
      </thead>
      <tbody>
        {VISTAS.map((tipo) => {
          const acceso = acceder(memoria, { clase: 'leer', como: tipo }).accesos.at(-1);
          const permitido = acceso?.permiso.permitido === true;
          const { valor, rotulo } = MUESTRAS[tipo];
          const nombre = EN_C[tipo];
          return (
            <tr key={tipo} data-permitido={permitido ? '' : undefined}>
              <th scope="row">
                <code>{nombre}</code>
              </th>
              <td>{acceso?.leido ?? 'sin valor'}</td>
              <td>{permitido ? 'permitido' : 'indefinido'}</td>
              {medio === 'pantalla' && (
                <td className="efectivo-botones">
                  {boton({ clase: 'leer', como: tipo }, 'Leer', `Leer como ${nombre}`)}
                  {boton(
                    { clase: 'escribir', como: tipo, valor },
                    `Escribir ${rotulo}`,
                    `Escribir ${rotulo} como ${nombre}`,
                  )}
                  {boton(
                    { clase: 'copiar', desde: tipo, valor },
                    'memcpy',
                    `Copiar con memcpy un ${nombre} que vale ${rotulo}`,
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

function Historia({ estado: { memoria }, pieza }: Props) {
  if (memoria.accesos.length === 0) return null;
  return (
    <div className="efectivo-historia">
      {memoria.accesos.map(({ operacion, permiso }, lugar) => {
        const id = `acceso-${String(lugar)}`;
        return (
          <div
            key={id}
            className="efectivo-acceso"
            data-prohibido={permiso.permitido ? undefined : ''}
            {...pieza(id)}
          >
            <code>{sentenciaDe(operacion)}</code>
            <span>{permiso.permitido ? 'permitido' : 'comportamiento indefinido'}</span>
          </div>
        );
      })}
    </div>
  );
}

function Vista(props: Props) {
  return (
    <div className="efectivo">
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
  ajustes: [
    {
      clase: 'elegir',
      id: 'sitio',
      rotulo: 'De dónde sale la memoria',
      ayuda: 'Una variable nace con su tipo y no lo cambia. Lo que da malloc llega sin ninguno.',
      opciones: [
        { valor: PEDIDO, rotulo: 'malloc(4)' },
        ...VISTAS.map((tipo) => ({
          valor: tipo,
          rotulo: nombreDelSitio({ clase: 'declarado', tipo }),
        })),
      ],
      leer: ({ sitio }) => (sitio.clase === 'pedido' ? PEDIDO : sitio.tipo),
      poner: (configuracion, valor) => ({ ...configuracion, sitio: sitioDe(valor) }),
    },
  ],
});
