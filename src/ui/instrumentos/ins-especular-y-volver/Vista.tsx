import type { CSSProperties, ReactNode } from 'react';
import { cabe, CLASES } from '#dominio/instrumentos/ins-especular-y-volver/apunte.ts';
import type { Apunte, Clase } from '#dominio/instrumentos/ins-especular-y-volver/apunte.ts';
import { mesaDeEspecularYVolver } from '#dominio/instrumentos/ins-especular-y-volver/instrumento.ts';
import {
  escribir,
  gastado,
  PRECIOS,
  sinCompilar,
} from '#dominio/instrumentos/ins-especular-y-volver/motor.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { numerosDe } from '#ui/instrumentos/formas/ejes.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { AtributosDePieza, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { puntosDe, topeDe } from './cuentas.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeEspecularYVolver>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Cada clase de dato tiene su forma: el entero, un cuadrado; el decimal, un círculo, y el texto, un rombo. */
const Forma = ({ clase, como }: { readonly clase: Clase; readonly como?: string }) => (
  <i aria-hidden className="apuesta-forma" data-clase={clase} data-como={como} />
);

/** Un hueco por clase de dato. Los abiertos son los que se han visto, o los que se dejan pasar. */
const Placa = ({
  que,
  deja,
  llega,
  suya,
}: {
  /** Lo que dicen los huecos abiertos: «ha visto», «supone». */
  readonly que: string;
  readonly deja: Apunte;
  /** El dato que se acaba de poner delante. Si su hueco está cerrado, choca. */
  readonly llega: Clase | undefined;
  readonly suya: Partial<AtributosDePieza>;
}) => (
  <span className="apuesta-placa" {...suya}>
    <small>{que}</small>
    {CLASES.map((clase) => (
      <span
        key={clase}
        className="apuesta-hueco"
        data-abierto={cabe(clase, deja) ? '' : undefined}
        data-llega={llega !== clase ? undefined : cabe(clase, deja) ? 'cabe' : 'choca'}
      >
        <Forma clase={clase} />
        {clase}
      </span>
    ))}
  </span>
);

const Mesa = ({
  cual,
  nombre,
  como,
  precio,
  trabaja,
  suya,
  children,
}: {
  readonly cual: 'interprete' | 'codigo';
  readonly nombre: string;
  /** Cómo está ahora: «esperando», «listo», «no hay». */
  readonly como: string;
  /** Los pasos que gasta en cada llamada. */
  readonly precio: number | null;
  /** Si la última llamada la ha hecho él. */
  readonly trabaja: boolean;
  readonly suya: AtributosDePieza;
  readonly children: ReactNode;
}) => (
  <div className="apuesta-mesa" data-cual={cual} data-trabaja={trabaja ? '' : undefined} {...suya}>
    <p className="apuesta-quien">
      <b>{nombre}</b>
      <span data-valor>{como}</span>
      <small>{precio === null ? '\u00a0' : `${precio} pasos cada una`}</small>
    </p>
    {children}
  </div>
);

function Interprete({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { apunte, contador, umbral, historia } = estado;
  const ultima = historia.at(-1);
  const suya = ultima?.como === 'interpreta' || ultima?.como === 'vuelve';
  return (
    <Mesa
      cual="interprete"
      nombre="El intérprete"
      como={estado.codigo === null ? 'trabajando' : 'esperando'}
      precio={PRECIOS.interpretar}
      trabaja={suya}
      suya={pieza('interprete')}
    >
      <Placa
        que="ha visto"
        deja={apunte}
        llega={suya ? ultima.clase : undefined}
        suya={pieza('interprete/apunte')}
      />
      <p className="apuesta-contador" {...pieza('interprete/contador')}>
        <span>
          {Array.from({ length: umbral }, (_, i) => (
            <i key={i} aria-hidden data-lleno={i < contador ? '' : undefined} />
          ))}
        </span>
        <b data-valor>
          {contador} de {umbral}
        </b>
        <small>para compilar</small>
      </p>
    </Mesa>
  );
}

function Codigo({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { codigo, historia, vueltas } = estado;
  const ultima = historia.at(-1);
  // El que se acaba de tirar se ve todavía, con el dato que no cabía delante.
  const supone = codigo ?? (ultima?.como === 'vuelve' ? ultima.suponia : null);
  const corre = ultima?.como === 'con-guardas' || ultima?.como === 'general';
  const precio = supone === 'cualquiera' ? PRECIOS.general : PRECIOS.conGuardas;
  return (
    <div className="apuesta-codigo" data-hay={codigo === null ? (supone === null ? 'no' : 'tirado') : 'si'}>
      <Mesa
        cual="codigo"
        nombre="El código"
        como={codigo === null ? 'no hay' : 'listo'}
        precio={supone === null ? null : precio}
        trabaja={corre}
        suya={pieza('codigo')}
      >
        {supone === null ? (
          <p className="apuesta-vacio">
            {vueltas === 0 ? 'Aún no se ha compilado' : 'Se tiró, y no hay otro'}
          </p>
        ) : (
          <Placa
            que={codigo === null ? 'suponía' : 'supone'}
            deja={supone}
            llega={corre || codigo === null ? ultima?.clase : undefined}
            suya={codigo === null ? {} : pieza('codigo/supuesto')}
          />
        )}
        {supone !== null && codigo === null && <p className="apuesta-salida">No cabe, y se tira</p>}
        {codigo === 'cualquiera' && <p className="apuesta-salida">Aquí cabe todo</p>}
        {codigo !== null && codigo !== 'cualquiera' && (
          <p className="apuesta-salida" {...pieza('codigo/salida')}>
            Si no cabe, vuelve
          </p>
        )}
      </Mesa>
    </div>
  );
}

/** Lo que gasta cada manera, con las llamadas debajo de su sitio. */
function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { cola, lugar, hechas, historia } = estado;
  const quedan = cola.slice(lugar);
  const cuantas = hechas + quedan.length;
  const tope = Math.max(topeDe(cuantas), gastado(estado));
  const camino = (puntos: ReturnType<typeof puntosDe>): string =>
    `M${puntos.map(([llamadas, pasos]) => `${llamadas} ${tope - pasos}`).join('L')}`;
  const medidas: Medidas = { '--llamadas': cuantas };
  return (
    <div className="apuesta-cuentas" style={medidas}>
      <p className="apuesta-leyenda">
        <span data-trazo="con" {...pieza('gasto')}>
          <i aria-hidden />
          Compilando <b data-valor>{gastado(estado)}</b>
        </span>
        <span data-trazo="sin" {...pieza('gasto/sin-compilar')}>
          <i aria-hidden />
          Sin compilar <b data-valor>{sinCompilar(estado)}</b>
        </span>
      </p>
      <div className="apuesta-pasos" aria-hidden>
        {numerosDe({ desde: 0, hasta: tope }, 3).map((pasos) => {
          const alto: Medidas = { '--alto': pasos / tope };
          // Pegado al borde de arriba pisaría la leyenda.
          return pasos > tope * 0.92 ? null : (
            <small key={pasos} style={alto}>
              {pasos}
            </small>
          );
        })}
      </div>
      <svg viewBox={`0 0 ${cuantas} ${tope}`} preserveAspectRatio="none" aria-hidden>
        <path
          data-trazo="sin"
          d={camino([
            [0, 0],
            [hechas, sinCompilar(estado)],
          ])}
        />
        <path data-trazo="con" d={camino(puntosDe(historia))} />
      </svg>
      <small className="apuesta-eje">llamadas</small>
      <div className="apuesta-cola" {...pieza('llamadas')}>
        {historia.map(({ clase, como }, i) => (
          <Forma key={i} clase={clase} como={como} />
        ))}
        {quedan.map((clase, i) => (
          <Forma key={hechas + i} clase={clase} como="espera" />
        ))}
      </div>
    </div>
  );
}

function Vista({ estado, paso, pieza, relacion }: Props) {
  const { cola, lugar, hechas, codigo, historia } = estado;
  const siguiente = cola[lugar];
  const ultima = historia.at(-1);
  return (
    <Dibujo paso={paso}>
      <div className="apuesta-mesas">
        <p
          className="apuesta-siguiente"
          data-va={codigo === null ? 'interprete' : 'codigo'}
          {...pieza('llamadas/siguiente')}
        >
          {siguiente === undefined ? (
            'No quedan llamadas'
          ) : (
            <>
              <Forma clase={siguiente} />
              <code data-valor>{escribir(siguiente, hechas + 1).slice(1, -1)}</code>
            </>
          )}
        </p>
        <Interprete estado={estado} pieza={pieza} />
        <i
          className="apuesta-flecha"
          data-va="derecha"
          data-ahora={ultima?.compila === true ? '' : undefined}
          {...relacion('interprete/apunte', codigo === null ? 'codigo' : 'codigo/supuesto')}
        />
        {codigo === null && ultima?.como !== 'vuelve' && (
          <i
            className="apuesta-flecha"
            data-va="derecha"
            data-de="contador"
            {...relacion('interprete/contador', 'codigo')}
          />
        )}
        {codigo !== null && codigo !== 'cualquiera' && (
          <i className="apuesta-flecha" data-va="izquierda" {...relacion('codigo/salida', 'interprete')} />
        )}
        {codigo === null && ultima?.como === 'vuelve' && (
          <i className="apuesta-flecha" data-va="izquierda" data-ahora="" />
        )}
        <Codigo estado={estado} pieza={pieza} />
      </div>
      <Cuentas estado={estado} pieza={pieza} />
    </Dibujo>
  );
}

export default registrarVista(mesaDeEspecularYVolver, {
  Vista,
  viajes: viajesDe,
  ajustes,
  ajustables: ['elige-el-umbral'],
  acciones: () => CLASES.map((clase) => ({ tipo: 'llama', clase }) as const),
});
