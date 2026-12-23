import type { CSSProperties, ReactNode } from 'react';
import { mesaDeTornasol } from '#dominio/instrumentos/ins-pruebas-de-tornasol/instrumento.ts';
import type { Modelo } from '#dominio/instrumentos/ins-pruebas-de-tornasol/tornasol.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  arcoDe,
  atadurasDe,
  cableDe,
  centroDe,
  fuenteDe,
  muestrasDe,
  seAdelanta,
  tarjetasDe,
  textoDe,
  viajesDe,
} from './geometria.ts';
import type { Tarjeta } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeTornasol>;
type ParaDibujar = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Las medidas que la hoja de estilos necesita saber de una pieza. */
const con = (medidas: Medidas): Medidas => medidas;

const UnAcceso = ({ tarjeta, pieza }: Pick<Props, 'pieza'> & { readonly tarjeta: Tarjeta }) => (
  <span className="tor-tarjeta" data-clase={tarjeta.acceso.clase} {...pieza(tarjeta.pieza)}>
    {textoDe(tarjeta.acceso)}
  </span>
);

/** Un dibujo de líneas que ocupa todo el ancho, en tantos por ciento. */
const Lineas = ({ clase, children }: { readonly clase: string; readonly children: ReactNode }) => (
  <svg className={clase} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden focusable="false">
    {children}
  </svg>
);

/** Los programas, uno al lado de otro. Un arco une los accesos que no pueden cambiar de orden. */
function Programas({ estado, pieza, relacion }: ParaDibujar & Pick<Props, 'relacion'>) {
  const { prueba, fila } = estado;
  const tarjetas = tarjetasDe(prueba);
  return (
    <div className="tor-programas">
      <Lineas clase="tor-arcos">
        {atadurasDe(estado).map(({ antes, despues, suelta }) => (
          <path
            key={`${antes.id} ${despues.id}`}
            d={arcoDe(antes.columna, despues.columna, tarjetas.length)}
            data-suelta={suelta ? '' : undefined}
            {...(suelta ? {} : relacion(despues.pieza, antes.pieza))}
          />
        ))}
      </Lineas>
      {prueba.hilos.map(({ accesos, barrera }, hilo) => {
        const suyas = tarjetas.filter((tarjeta) => tarjeta.hilo === hilo);
        return (
          <div
            key={hilo}
            className="tor-hilo"
            style={con({ '--accesos': accesos.length })}
            {...pieza(`hilo-${hilo}`)}
          >
            <span className="tor-hilo__nombre">Hilo {hilo}</span>
            {suyas.map((tarjeta) => (
              <span key={tarjeta.id} className="tor-sitio">
                {fila.includes(tarjeta.id) ? (
                  <span className="tor-hueco">{textoDe(tarjeta.acceso)}</span>
                ) : (
                  <UnAcceso tarjeta={tarjeta} pieza={pieza} />
                )}
              </span>
            ))}
            {barrera !== null && (
              <span className="tor-barrera" {...pieza(`hilo-${hilo}/barrera`)}>
                <span>{barrera}</span>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

const MODELOS: Readonly<Record<Modelo, string>> = {
  sc: 'consistencia secuencial',
  tso: 'x86',
  debil: 'RISC-V',
};

/** La fila en la que todos los accesos llegan a la memoria, y lo que ha leído cada lectura. */
function Fila({ estado, pieza }: ParaDibujar) {
  const { prueba, modelo, fila } = estado;
  const tarjetas = tarjetasDe(prueba);
  const cuantas = tarjetas.length;
  const puestas = fila.flatMap((id) => tarjetas.filter((tarjeta) => tarjeta.id === id));
  const lecturas = puestas.flatMap((tarjeta, lugar) =>
    tarjeta.acceso.clase === 'lee' ? [{ tarjeta, lugar, fuente: fuenteDe(estado, tarjeta) }] : [],
  );
  return (
    <>
      <Lineas clase="tor-cables">
        {puestas.map((tarjeta, lugar) => (
          <path
            key={tarjeta.id}
            d={cableDe(tarjeta.columna, lugar, cuantas)}
            data-se-adelanta={seAdelanta(estado, tarjeta) ? '' : undefined}
            data-ultimo={lugar === fila.length - 1 ? '' : undefined}
          />
        ))}
        {/* La escritura propia que aún no ha salido la lee solo su hilo. */}
        {lecturas.map(({ tarjeta, lugar, fuente }) =>
          fuente === null || fila.includes(fuente.id) ? null : (
            <path key={`propia ${tarjeta.id}`} d={cableDe(fuente.columna, lugar, cuantas)} data-propia="" />
          ),
        )}
      </Lineas>
      <div className="tor-fila" {...pieza('fila')}>
        {tarjetas.map((_, lugar) => {
          const tarjeta = puestas[lugar];
          return (
            <span key={lugar} className="tor-puesto">
              {tarjeta === undefined ? (
                <span className="tor-numero">{lugar + 1}</span>
              ) : (
                <UnAcceso tarjeta={tarjeta} pieza={pieza} />
              )}
            </span>
          );
        })}
      </div>
      <div className="tor-lecturas">
        <Lineas clase="tor-fuentes">
          {lecturas.map(({ tarjeta, lugar, fuente }) => {
            const suLugar = fuente === null ? -1 : fila.indexOf(fuente.id);
            if (suLugar === -1) return null;
            const [sale, llega] = [centroDe(suLugar, cuantas), centroDe(lugar, cuantas)];
            return (
              <path
                key={tarjeta.id}
                data-ultimo={lugar === fila.length - 1 ? '' : undefined}
                d={`M${sale} 0C${sale} 75 ${llega} 75 ${llega} 0`}
              />
            );
          })}
        </Lineas>
        {lecturas.map(({ tarjeta, lugar, fuente }) => (
          <span
            key={tarjeta.id}
            className="tor-leido"
            data-ultimo={lugar === fila.length - 1 ? '' : undefined}
            style={con({ '--x': `${centroDe(lugar, cuantas)}%` })}
          >
            lee {fuente === null ? 0 : 1}
          </span>
        ))}
      </div>
      <p className="tor-rotulo">
        <span>
          Así llegan a la memoria, en <b>{MODELOS[modelo]}</b>
        </span>
      </p>
    </>
  );
}

/** La tira: cada trozo se tiñe cuando lo leído es lo que se busca. */
function Tira({ estado, sucesos, pieza }: ParaDibujar & Pick<Props, 'sucesos'>) {
  const muestras = muestrasDe(estado);
  const acabada = muestras.every(({ leido }) => leido !== null);
  const haSalido = muestras.every(({ leido, busca }) => leido === busca);
  // Lo que cambia en este paso espera a que llegue su valor.
  const [suceso] = sucesos;
  const recien =
    suceso?.tipo === 'puesto'
      ? tarjetasDe(estado.prueba).find(({ id }) => id === suceso.id)?.acceso
      : undefined;
  const registro = recien?.clase === 'lee' ? recien.registro : null;
  return (
    <div className="tor-tira" {...pieza('resultado')}>
      {muestras.map((muestra) => (
        <span
          key={muestra.registro}
          className="tor-trozo"
          data-tenida={muestra.leido === muestra.busca ? '' : undefined}
          data-otro={muestra.leido !== null && muestra.leido !== muestra.busca ? '' : undefined}
          data-recien={muestra.registro === registro ? '' : undefined}
        >
          <span className="tor-trozo__leido">
            {muestra.registro} ={' '}
            <b data-valor={muestra.registro === registro ? '' : undefined}>{muestra.leido ?? '?'}</b>
          </span>
          <span className="tor-trozo__busca">se busca {muestra.busca}</span>
        </span>
      ))}
      <span className="tor-tira__dicho" data-ha-salido={haSalido ? '' : undefined}>
        {!acabada ? '\u00A0' : haSalido ? 'Ha salido lo que se buscaba' : 'No es lo que se buscaba'}
      </span>
    </div>
  );
}

function Vista({ estado, sucesos, paso, pieza, relacion }: Props) {
  const columnas = tarjetasDe(estado.prueba).length;
  return (
    <div className="tor banco__desliza" style={con({ '--este-paso': paso, '--columnas': columnas })}>
      <div className="tor-lamina">
        <Programas estado={estado} pieza={pieza} relacion={relacion} />
        <Fila estado={estado} pieza={pieza} />
        <Tira estado={estado} sucesos={sucesos} pieza={pieza} />
      </div>
    </div>
  );
}

export default registrarVista(mesaDeTornasol, {
  Vista,
  viajes: ({ sucesos, estado }) => viajesDe(sucesos, estado),
});
