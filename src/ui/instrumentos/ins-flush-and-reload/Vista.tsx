import type { CSSProperties } from 'react';
import { mesaDeFlushReload } from '#dominio/instrumentos/ins-flush-and-reload/instrumento.ts';
import { candidatas, motor } from '#dominio/instrumentos/ins-flush-and-reload/motor.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { Valores } from '#ui/instrumentos/formas/Valores.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { arco, enLaEsfera } from './esfera.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeFlushReload>;
type Estado = Props['estado'];
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Lo que tarda la lectura más lenta. Es el final del reloj y lo que mide la columna más alta. */
const topeDe = ({ fallo, ruido }: Estado): number => fallo + ruido;

/** Los tres pasos de la técnica, y por cuál va. */
function Pasos({ estado: { fase, vaciar, medidas, ronda, rondas } }: Pick<Props, 'estado'>) {
  const pasos = [
    { texto: vaciar ? 'Vaciar' : 'Sin vaciar', hecho: fase !== 'sin-preparar' },
    { texto: 'Que lea', hecho: fase === 'leida' },
    { texto: 'Medir', hecho: fase === 'leida' && !medidas.includes(null) },
  ];
  return (
    <ol className="huella-pasos">
      {pasos.map(({ texto, hecho }, i) => (
        <li key={texto} data-hecho={hecho ? '' : undefined}>
          <i aria-hidden>{i + 1}</i>
          {texto}
        </li>
      ))}
      {rondas > 1 && (
        <li className="huella-ronda">
          ronda {ronda} de {rondas}
        </li>
      )}
    </ol>
  );
}

/** Media esfera, con el trozo de las lecturas rápidas pintado y la aguja en la última que se ha medido. */
function Reloj({ estado, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) {
  const { umbral, hechas } = estado;
  const tope = topeDe(estado);
  const suceso = sucesos.at(-1);
  const [x, y] = enLaEsfera(suceso?.tipo === 'medir' ? suceso.medida.ciclos / tope : 0, 15);
  return (
    <div className="huella-reloj" {...pieza('reloj')}>
      <svg viewBox="0 0 48 27" aria-hidden>
        <path d={arco(umbral / tope, 1)} />
        <path data-rapidas="" d={arco(0, umbral / tope)} />
        <path data-aguja="" d={`M24 24L${x.toFixed(1)} ${y.toFixed(1)}`} />
      </svg>
      <p>
        <b>El reloj</b>
        <span data-valor>
          {hechas} {hechas === 1 ? 'medida' : 'medidas'}
        </span>
      </p>
    </div>
  );
}

function comoEsta({ fase, vaciar, umbral, medidas }: Estado, linea: number): string {
  const medida = medidas[linea] ?? null;
  if (medida === null) return fase === 'vacia' && vaciar ? 'fuera' : 'oculta';
  if (medida.repetida) return 'repetida';
  return medida.ciclos < umbral ? 'rapida' : 'lenta';
}

function Linea({
  linea,
  estado,
  pieza,
  actuar,
}: { readonly linea: number } & Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const { medidas, rapidas, rondas } = estado;
  const medida = medidas[linea] ?? null;
  const mide: Medidas = { '--mide': medida === null ? 0 : medida.ciclos / topeDe(estado) };
  const como = comoEsta(estado, linea);
  return (
    <span
      className="huella-linea"
      data-como={como}
      data-sospecha={candidatas(estado).includes(linea) ? '' : undefined}
      style={mide}
      onClick={
        actuar === null
          ? undefined
          : () => {
              actuar({ tipo: 'medir', linea });
            }
      }
      {...pieza(`linea/${linea}`)}
    >
      <b data-valor>{medida?.ciclos ?? (como === 'fuera' ? '–' : '?')}</b>
      <i aria-hidden />
      <small>{linea}</small>
      {rondas > 1 && (
        <span className="huella-veces" aria-hidden>
          {Array.from({ length: rondas }, (_, i) => (
            <i key={i} data-llena={i < (rapidas[linea] ?? 0) ? '' : undefined} />
          ))}
        </span>
      )}
    </span>
  );
}

/** Con muchas líneas no cabría la lista, y con saber cuántas quedan basta. */
function deducido(estado: Estado): string {
  const cuales = candidatas(estado).length;
  return cuales > 3 ? `${cuales} líneas` : (motor.examinar(estado, 'deduccion')?.valor ?? '');
}

function Vista({ estado, sucesos, medio, paso, pieza, relacion, actuar }: Props) {
  const { fase, medidas, umbral } = estado;
  const raya: Medidas = { '--umbral': umbral / topeDe(estado) };
  return (
    <Dibujo paso={paso}>
      <Pasos estado={estado} />
      <div className="huella-quienes">
        <div className="huella-victima" data-lee={fase === 'leida' ? '' : undefined} {...pieza('victima')}>
          <b>La víctima</b>
          <span data-valor>{fase === 'leida' ? 'ha leído una' : 'en espera'}</span>
        </div>
        <Reloj estado={estado} sucesos={sucesos} pieza={pieza} />
        <i
          className="huella-flecha"
          data-ahora={fase === 'leida' ? '' : undefined}
          {...relacion('victima', 'cache')}
        />
      </div>
      <div className="huella-lineas" style={raya} {...pieza('cache')}>
        {medidas.map((_, linea) => (
          <Linea key={linea} linea={linea} estado={estado} pieza={pieza} actuar={actuar} />
        ))}
      </div>
      <p className="huella-raya">
        <span>
          <i aria-hidden /> {umbral} ciclos. Por debajo, ya estaba en la caché.
        </span>
        {medio === 'pantalla' && (
          <span data-ahora={actuar === null ? undefined : ''}>Toca una línea y mídela</span>
        )}
      </p>
      <Valores
        valores={[{ id: 'deduccion', nombre: 'Se deduce', valor: deducido(estado) }]}
        letras={28}
        pieza={pieza}
      />
    </Dibujo>
  );
}

export default registrarVista(mesaDeFlushReload, {
  Vista,
  viajes: viajesDe,
  // Para no medirlas todas: con las que hagan falta, se pasa a la ronda siguiente.
  acciones: ({ fase, ronda, rondas }) =>
    fase === 'leida' && ronda < rondas ? [{ tipo: 'preparar' } as const] : [],
});
