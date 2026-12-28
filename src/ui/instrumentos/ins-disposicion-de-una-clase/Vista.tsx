/**
 * Arriba, la clase escrita, con lo que se puede cambiar en cada línea. La flecha la sube, el tipo pasa al siguiente, y lo que
 * se puede poner delante espera a la derecha y salta a su sitio al tocarlo. Debajo, un objeto en la memoria, en filas de ocho
 * bytes. Cada miembro mide lo que ocupa, y lo que va rayado no lo usa nadie. Al pie, lo que no está en los objetos.
 */
import { Fragment } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { huecosDe, NOMBRE, sinUsar } from '#dominio/instrumentos/ins-disposicion-de-una-clase/clase.ts';
import type { Miembro, Objeto } from '#dominio/instrumentos/ins-disposicion-de-una-clase/clase.ts';
import { insDisposicionDeUnaClase } from '#dominio/instrumentos/ins-disposicion-de-una-clase/instrumento.ts';
import {
  FUNCION,
  idDeHueco,
  idDeMiembro,
  idDeParte,
  idEnElObjeto,
  idFuera,
  objetoDe,
} from '#dominio/instrumentos/ins-disposicion-de-una-clase/motor.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-disposicion-de-una-clase/motor.ts';
import type { Medidas } from '#ui/instrumentos/formas/comun.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';

type Props = PropsDeVista<typeof insDisposicionDeUnaClase>;
type Comunes = Pick<Props, 'estado' | 'pieza'>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
/** Los bytes de una fila. */
const FILA = 8;

/* La clase escrita ----------------------------------------------------------------------------------------- */

function Linea({
  miembro,
  lugar,
  estado,
  pieza,
  actuar,
}: Comunes & Pick<Props, 'actuar'> & { readonly miembro: Miembro; readonly lugar: number }) {
  const { nombre, tipo, estatico, sinSitio } = miembro;
  /** Lo que se cambia al tocar una parte, sin que se abra además su nota. */
  const cambia = (que: Exclude<Accion['tipo'], 'seguir'>) => ({
    'data-se-toca': si(actuar !== null),
    onClick:
      actuar === null
        ? undefined
        : (evento: MouseEvent) => {
            evento.preventDefault();
            actuar({ tipo: que, miembro: nombre });
          },
  });
  const puesto = tipo === 'Vacia' ? sinSitio === true : estatico === true;
  const delante = (
    <span
      className="clase-delante"
      data-puesto={si(puesto)}
      {...pieza(idDeParte(nombre, 'delante'))}
      {...cambia('alternar')}
    >
      <code data-valor>
        {puesto ? '' : '+ '}
        {tipo === 'Vacia' ? '[[no_unique_address]]' : 'static'}
      </code>
    </span>
  );
  return (
    <div className="clase-linea" data-colocada={si(lugar < estado.van)} {...pieza(idDeMiembro(nombre))}>
      <span className="clase-sube" {...pieza(idDeParte(nombre, 'sitio'))} {...(lugar > 0 && cambia('subir'))}>
        <b data-valor>{lugar + 1}</b>
        {lugar > 0 && <i aria-hidden="true" />}
      </span>
      {puesto && delante}
      <code className="clase-tipo" {...pieza(idDeParte(nombre, 'tipo'))} {...cambia('otro-tipo')}>
        <b data-valor>{tipo}</b>
      </code>
      <code>{nombre};</code>
      {!puesto && delante}
    </div>
  );
}

/* Un objeto en la memoria ---------------------------------------------------------------------------------- */

/** Desde dónde y cuánto, en bytes de su fila. Nada se parte entre dos: lo que mide ocho empieza en un múltiplo de ocho. */
const enSuFila = (desde: number, bytes: number): Medidas => ({
  gridRow: Math.floor(desde / FILA) + 1,
  gridColumn: `${(desde % FILA) + 2} / span ${Math.max(1, bytes)}`,
});

function Memoria({ estado, objeto, pieza }: Comunes & { readonly objeto: Objeto }) {
  // Sitio para todos aunque los cambien por `double`. Si creciera, movería lo que hay detrás.
  const filas = estado.miembros.length;
  const llenas = Math.max(1, Math.ceil((objeto.mide ?? objeto.ocupa) / FILA));
  const medidas: Medidas = { '--filas': filas };
  return (
    <div className="clase-memoria" style={medidas}>
      {Array.from({ length: llenas }, (_, fila) => (
        <Fragment key={fila}>
          <small style={{ gridRow: fila + 1 }} aria-hidden="true">
            {fila * FILA}
          </small>
          <i className="clase-fila" style={{ gridRow: fila + 1 }} aria-hidden="true" />
        </Fragment>
      ))}
      {huecosDe(objeto).map((hueco) => (
        <span
          key={idDeHueco(hueco)}
          className="clase-hueco"
          style={enSuFila(hueco.desde, hueco.bytes)}
          {...pieza(idDeHueco(hueco))}
        >
          <b data-valor>{hueco.bytes}</b>
        </span>
      ))}
      {objeto.colocados
        .filter(({ bits }) => bits > 0)
        .map(({ componente, desde, bits }) => (
          <span
            key={componente}
            className="clase-bloque"
            style={enSuFila(desde / 8, bits / 8)}
            {...pieza(idEnElObjeto(componente))}
          >
            <code>{componente}</code>
          </span>
        ))}
    </div>
  );
}

const Renglon = ({ rotulo, children }: { readonly rotulo: string; readonly children: ReactNode }) => (
  <p className="clase-aparte">
    <small>{rotulo}</small>
    {children}
  </p>
);

/** Lo que no ocupa sitio en el objeto: las vacías que comparten su byte, los estáticos y la función. */
function Aparte({ estado, objeto, pieza }: Comunes & { readonly objeto: Objeto }) {
  const comparten = objeto.colocados.filter(({ bits }) => bits === 0);
  const estaticos = estado.miembros.slice(0, estado.van).filter(({ estatico }) => estatico === true);
  return (
    <div>
      <Renglon rotulo="Sin sitio propio">
        {comparten.length === 0 && <small>ninguno</small>}
        {comparten.map(({ componente, desde }) => (
          <span key={componente} className="clase-suelta" {...pieza(idEnElObjeto(componente))}>
            <code data-valor>
              {componente}, en el {desde / 8}
            </code>
          </span>
        ))}
      </Renglon>
      <div className="clase-fuera" {...pieza('fuera')}>
        <Renglon rotulo="Una para todos">
          <span className="clase-suelta" {...pieza(idFuera(FUNCION))}>
            <code>{FUNCION}()</code>
          </span>
          {estaticos.map(({ nombre, tipo }) => (
            <span key={nombre} className="clase-suelta" {...pieza(idFuera(nombre))}>
              <code data-valor>
                {tipo} {nombre}
              </code>
            </span>
          ))}
        </Renglon>
      </div>
    </div>
  );
}

const enBytes = (cuantos: number): string => `${cuantos} ${cuantos === 1 ? 'byte' : 'bytes'}`;

function Medida({ objeto }: { readonly objeto: Objeto }) {
  const nadie = sinUsar(objeto);
  return (
    <p className="clase-medida">
      <b data-valor>
        {objeto.mide === null ? `Lleva ${enBytes(objeto.ocupa)}` : `Mide ${enBytes(objeto.mide)}`}
      </b>
      {nadie > 0 && <span>{nadie} sin usar</span>}
    </p>
  );
}

function Vista({ estado, paso, pieza, actuar }: Props) {
  const objeto = objetoDe(estado satisfies Estado);
  const comunes = { estado, pieza };
  return (
    <Dibujo paso={paso} mira=".clase-memoria">
      <div className="clase">
        <div className="clase-escrita">
          <code>
            class {NOMBRE} {'{'}
          </code>
          {estado.miembros.map((miembro, lugar) => (
            <Linea key={miembro.nombre} miembro={miembro} lugar={lugar} {...comunes} actuar={actuar} />
          ))}
        </div>
        <div className="clase-objeto" {...pieza('objeto')}>
          <Medida objeto={objeto} />
          <Memoria {...comunes} objeto={objeto} />
        </div>
        <Aparte {...comunes} objeto={objeto} />
      </div>
    </Dibujo>
  );
}

export default registrarVista(insDisposicionDeUnaClase, { Vista });
