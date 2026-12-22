import type { CSSProperties } from 'react';
import { mesaDeErrores } from '#dominio/instrumentos/ins-errores-paso-a-paso/instrumento.ts';
import { textoDe } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { useALaVista } from './a-la-vista.ts';
import { montonDe, tiempoDe } from './geometria.ts';
import type { Bloque, Byte, Monton, Tiempo, Vida } from './geometria.ts';
import { lecturaDe } from './historia.ts';
import { leerPrograma } from './leer.ts';
import { estadoEn, viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeErrores>;
type ConPieza = Pick<Props, 'pieza'>;

const conNumeros = (
  numeros: Readonly<Record<`--${string}`, number>>,
): CSSProperties & Readonly<Record<`--${string}`, number>> => numeros;

/* — El tiempo ———————————————————————————————————————————————————————————— */

/** Un aspa y un ojo, como los que se ponen a lápiz en un margen. */
function Marca({ cual }: { readonly cual: 'error' | 'sintoma' }) {
  return (
    <svg className="errores-marca" viewBox="0 0 12 12" data-cual={cual} aria-hidden="true">
      {cual === 'error' ? (
        <path d="M2 2.4L10 9.8M9.7 2L2.3 10" />
      ) : (
        <>
          <path d="M.8 6C3.2 2.4 8.8 2.4 11.2 6 8.8 9.6 3.2 9.6.8 6z" />
          <circle cx="6" cy="6" r="1.6" />
        </>
      )}
    </svg>
  );
}

function Regla({ tiempo, pieza }: { readonly tiempo: Tiempo } & ConPieza) {
  const { lineas, hilo } = tiempo;
  return (
    <div className="errores-regla" {...pieza('programa')}>
      {lineas.map(({ id, numero, momento, marca }) => (
        <span
          key={id}
          className="errores-linea"
          data-cuando={momento}
          style={conNumeros({ '--desde': numero })}
          {...pieza(id)}
        >
          {numero}
          {marca !== null && <Marca cual={marca} />}
        </span>
      ))}
      {hilo !== null && (
        <span
          className="errores-hilo"
          data-notado={hilo.notado ? '' : undefined}
          style={conNumeros({ '--causa': hilo.causa, '--hasta': hilo.hasta })}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

function VidaDibujada({ vida, pieza }: { readonly vida: Vida } & ConPieza) {
  const { id, variable, bytes, carril, desde, hasta, vivo, nombre } = vida;
  const largo = hasta - desde + 1;
  return (
    <span
      className="errores-vida"
      data-vivo={vivo ? '' : undefined}
      data-lado={nombre.lado}
      style={conNumeros({
        '--desde': desde,
        '--largo': largo,
        '--carril': carril + 1,
        '--sitio': nombre.hasta - nombre.desde + 1,
      })}
      {...pieza(id)}
    >
      <span className="errores-nombre">
        {variable} <small>{bytes}</small>
      </span>
    </span>
  );
}

function Tiempos({ tiempo, pieza }: { readonly tiempo: Tiempo } & ConPieza) {
  return (
    <div
      className="errores-tiempo"
      style={conNumeros({ '--lineas': tiempo.lineas.length, '--carriles': Math.max(1, tiempo.carriles) })}
    >
      <Regla tiempo={tiempo} pieza={pieza} />
      <div className="errores-vidas" {...pieza('objetos')}>
        {tiempo.vidas.map((vida) => (
          <VidaDibujada key={vida.id} vida={vida} pieza={pieza} />
        ))}
        {tiempo.aspas.map(({ linea, carril }) => (
          <span
            key={linea}
            className="errores-golpe"
            style={conNumeros({ '--desde': linea, '--carril': carril + 1 })}
            aria-hidden="true"
          >
            <Marca cual="error" />
          </span>
        ))}
      </div>
    </div>
  );
}

/* — Lo que se lee ————————————————————————————————————————————————————————— */

function Renglon({ estado: { programa, hechas } }: Pick<Props, 'estado'>) {
  const estado = estadoEn(programa, hechas);
  const codigo = textoDe(programa)[hechas - 1];
  const { salida, aviso } = estado === null ? { salida: null, aviso: null } : lecturaDe(programa, estado);
  return (
    <div className="errores-renglon">
      <p className="errores-toca">
        {codigo === undefined ? (
          'Todavía no se ha ejecutado ninguna línea.'
        ) : (
          <>
            <b>{hechas}</b> <code>{codigo}</code>
          </>
        )}
      </p>
      {salida !== null && (
        <p className="errores-salida">
          <samp>{salida}</samp>
        </p>
      )}
      {aviso !== null && <p className="errores-aviso">{conCodigo(aviso)}</p>}
    </div>
  );
}

/** Lo que va entre acentos graves, en la letra del código. */
const conCodigo = (texto: string) =>
  texto.split('`').map((trozo, i) => (i % 2 === 1 ? <code key={i}>{trozo}</code> : trozo));

/** El programa entero, en una hoja ancha. Tocar una línea lleva la historia hasta ella. */
function Listado({
  estado: { programa, hechas },
  tiempo,
  irA,
  llega,
}: Pick<Props, 'estado' | 'irA'> & { readonly tiempo: Tiempo; readonly llega: number }) {
  const trozo = useALaVista<HTMLOListElement>('[data-cuando="ahora"]', hechas);
  return (
    <ol className="errores-listado banco__desliza" ref={trozo}>
      {textoDe(programa).map((codigo, i) => {
        const numero = i + 1;
        const marca = tiempo.lineas[i]?.marca ?? null;
        const dentro = (
          <>
            <span className="errores-numero">{numero}</span>
            <code>{codigo}</code>
            {marca !== null && <Marca cual={marca} />}
          </>
        );
        return (
          <li key={numero} data-cuando={tiempo.lineas[i]?.momento}>
            {irA === null || numero > llega ? (
              <span className="errores-orden">{dentro}</span>
            ) : (
              <button
                type="button"
                className="errores-orden"
                aria-current={numero === hechas ? 'step' : undefined}
                onClick={(evento) => {
                  evento.preventDefault();
                  irA(numero);
                }}
              >
                {dentro}
              </button>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* — El montón ———————————————————————————————————————————————————————————— */

function Bytes({ bytes }: { readonly bytes: readonly Byte[] }) {
  return bytes.map(({ lugar, cifras, letra, autoria, conDueno, nuevo }) => (
    <span
      key={lugar}
      className="errores-byte"
      data-autoria={autoria}
      data-letra={letra === null ? undefined : ''}
      data-de-nadie={conDueno ? undefined : ''}
      data-nuevo={nuevo ? '' : undefined}
    >
      {autoria === 'nadie' ? (
        '·'
      ) : (
        <>
          {autoria !== 'glibc' && <b>{letra ?? ' '}</b>}
          <i>{cifras}</i>
        </>
      )}
    </span>
  ));
}

function BloqueDibujado({ bloque, pieza }: { readonly bloque: Bloque } & ConPieza) {
  const { id, en, sitio, libre, cabecera, palabras } = bloque;
  return (
    <div
      className="errores-bloque"
      data-libre={libre ? '' : undefined}
      style={conNumeros({
        '--fila': Math.floor(sitio / 2) + 1,
        '--fila-estrecha': sitio,
        '--sitios': palabras.length + 1,
      })}
      {...pieza(id)}
    >
      <span
        className="errores-cabecera"
        data-pisada={cabecera.pisada ? '' : undefined}
        {...pieza(cabecera.id)}
      >
        <span className="errores-mide">
          <b>{en}</b> mide {cabecera.mide}
        </span>
        <span className="errores-octeto">
          <Bytes bytes={cabecera.bytes} />
        </span>
      </span>
      {palabras.map((palabra) => (
        <span key={palabra.id} className="errores-palabra" {...pieza(palabra.id)}>
          <Bytes bytes={palabra.bytes} />
        </span>
      ))}
    </div>
  );
}

/** Un sitio de ocho bytes: su fila y su mitad, con 16 bytes por fila y con 8. */
const enSitio = (sitio: number) =>
  conNumeros({
    '--fila': Math.floor(sitio / 2) + 1,
    '--mitad': (sitio % 2) + 1,
    '--fila-estrecha': sitio,
  });

function MontonDibujado({
  monton,
  hechas,
  pieza,
}: { readonly monton: Monton; readonly hechas: number } & ConPieza) {
  const { bloques, tabla, cima, punteros, filas, filasEstrechas } = monton;
  const trozo = useALaVista<HTMLDivElement>('[data-nuevo]', hechas);
  return (
    <div
      ref={trozo}
      className="errores-memoria banco__desliza"
      style={conNumeros({ '--filas': filas, '--filas-estrechas': filasEstrechas })}
    >
      <div className="errores-punteros" {...pieza('punteros')}>
        <span className="errores-rotulo">punteros</span>
        {punteros.map(({ id, variable, direccion, colgante, fila, filaEstrecha }) => (
          <span
            key={id}
            className="errores-puntero"
            data-colgante={colgante ? '' : undefined}
            style={conNumeros({ '--fila': fila + 1, '--fila-estrecha': filaEstrecha + 1 })}
            {...pieza(id)}
          >
            <span>{variable}</span>
            <small>→ {direccion}</small>
          </span>
        ))}
      </div>
      <div className="errores-monton" {...pieza('monton')}>
        <span className="errores-rotulo errores-rotulo--monton">el montón</span>
        {bloques.map((bloque) => (
          <BloqueDibujado key={bloque.id} bloque={bloque} pieza={pieza} />
        ))}
        {tabla !== null && (
          <>
            <span className="errores-tabla" style={enSitio(tabla.sitio)} {...pieza('tabla-de-listas')}>
              listas de libres
            </span>
            {tabla.listas.map(({ id, tamano, cadena, sitio }) => (
              <span key={id} className="errores-lista" style={enSitio(sitio)} {...pieza(id)}>
                de {tamano}: <b data-valor>{cadena}</b>
              </span>
            ))}
          </>
        )}
        {cima !== null && (
          <span className="errores-cima" style={enSitio(cima.sitio)} {...pieza('cima')}>
            la cima: <b data-valor>{cima.mide}</b>
          </span>
        )}
      </div>
    </div>
  );
}

function Vista({ estado, anterior, pieza, irA, medio }: Props) {
  const { programa, hechas } = estado;
  const tiempo = tiempoDe(programa, hechas);
  const monton = montonDe(programa, hechas, anterior !== null);
  return (
    <div className="errores banco__desliza">
      <Tiempos tiempo={tiempo} pieza={pieza} />
      <Renglon estado={estado} />
      <Listado estado={estado} tiempo={tiempo} irA={medio === 'papel' ? null : irA} llega={programa.length} />
      {monton !== null && <MontonDibujado monton={monton} hechas={hechas} pieza={pieza} />}
    </div>
  );
}

export default registrarVista(mesaDeErrores, {
  Vista,
  viajes: ({ anterior, estado }) => {
    const antes = estadoEn(anterior.programa, anterior.hechas);
    const ahora = estadoEn(estado.programa, estado.hechas);
    const seguido = anterior.programa === estado.programa && estado.hechas === anterior.hechas + 1;
    return antes === null || ahora === null || !seguido ? [] : viajesDe(estado.programa, antes, ahora);
  },
  ajustables: ['el-apodo', 'dos-veces', 'libre'],
  ajustes: [
    {
      clase: 'texto',
      id: 'programa',
      rotulo: 'El programa',
      ayuda: 'Valen `malloc`, `free`, `strcpy`, `puts` y dar a un puntero el valor de otro.',
      renglones: 8,
      leer: ({ programa }) => textoDe(programa).join('\n'),
      poner: (_, texto) => {
        const programa = leerPrograma(texto);
        return 'error' in programa ? programa : { programa };
      },
    },
  ],
});
