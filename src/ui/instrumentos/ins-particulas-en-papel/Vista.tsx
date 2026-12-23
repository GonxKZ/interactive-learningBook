/**
 * La caja de partículas, impresa en la página. Cada una se coge con el dedo y se deja en otra casilla, y la
 * hoja de debajo tiene las mismas columnas que la caja: el camino de una partícula se lee de arriba abajo.
 */
import { useRef } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import { dibujar, estaDentro } from '#dominio/instrumentos/ins-particulas-en-papel/caja.ts';
import type { Caja, Particula } from '#dominio/instrumentos/ins-particulas-en-papel/caja.ts';
import { CONJETURAS, IDS_DE_CONJETURA } from '#dominio/instrumentos/ins-particulas-en-papel/conjeturas.ts';
import type { IdConjetura } from '#dominio/instrumentos/ins-particulas-en-papel/conjeturas.ts';
import {
  examenDe,
  hojaDe,
  PASOS_DE_LA_PRUEBA,
} from '#dominio/instrumentos/ins-particulas-en-papel/estado.ts';
import { mesaDeLaCaja } from '#dominio/instrumentos/ins-particulas-en-papel/instrumento.ts';
import { conSigno, escribirNumero } from '#dominio/instrumentos/ins-particulas-en-papel/palabras.ts';
import { idDeParticula } from '#dominio/instrumentos/ins-particulas-en-papel/piezas.ts';
import { useEfectoDeDibujo } from '../../laboratorio/Lienzos.tsx';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { useAsomar } from '../comun/asomar.ts';
import { alLado, camino, casillaBajo, columnaDe, cuantasJuntas, filasDeLaHoja, nivelDe } from './sitios.ts';

type Props = PropsDeVista<typeof mesaDeLaCaja>;
type Medidas<Nombre extends `--${string}`> = CSSProperties & Readonly<Record<Nombre, number>>;

/** Lo que hay que mover el dedo, en píxeles, para que sea coger y no tocar. */
const TEMBLOR = 5;

interface Gesto {
  readonly nombre: string;
  readonly elemento: HTMLElement;
  /** El dedo que la lleva. Los demás no la mueven ni cogen otra. */
  readonly dedo: number;
  readonly x: number;
  readonly y: number;
  llevando: boolean;
}

/** Deja la partícula en el sitio que le da el dibujo, de golpe o volviendo desde donde la soltaron. */
function posar(elemento: HTMLElement, { deGolpe }: { readonly deGolpe: boolean }): void {
  elemento.style.transform = '';
  // Con la caja nueva ya medida, quitarle después la marca no la hace volver poco a poco.
  if (deGolpe) elemento.getBoundingClientRect();
  elemento.removeAttribute('data-en-la-mano');
}

/** Coger una partícula, llevarla y soltarla. Mientras va en la mano se mueve el dibujo, no el modelo. */
function useMano({ estado, actuar }: Pick<Props, 'estado' | 'actuar'>) {
  const gesto = useRef<Gesto | null>(null);
  /** La que se acaba de soltar en otra casilla: se queda donde la dejó la mano hasta que cambia la caja. */
  const soltada = useRef<HTMLElement | null>(null);
  const vieneDeSoltar = useRef(false);

  useEfectoDeDibujo(() => {
    const enElAire = gesto.current?.elemento ?? null;
    gesto.current = null;
    for (const elemento of [soltada.current, enElAire])
      if (elemento !== null) posar(elemento, { deGolpe: true });
    soltada.current = null;
  }, [estado]);

  const casillaDe = (marco: HTMLElement, elemento: HTMLElement): number | null => {
    const primera = marco.querySelector('[data-casilla]')?.getBoundingClientRect();
    const { left, width } = elemento.getBoundingClientRect();
    return primera === undefined
      ? null
      : casillaBajo(left + width / 2, primera.left, primera.width, estado.inicial.ancho);
  };
  const senalar = (marco: HTMLElement, casilla: number | null): void => {
    for (const elemento of marco.querySelectorAll<HTMLElement>('[data-casilla]')) {
      elemento.toggleAttribute('data-destino', elemento.dataset['casilla'] === String(casilla));
    }
  };

  return {
    onPointerDown: (evento: PointerEvent<HTMLDivElement>) => {
      // Una que no se ha movido no está en la mano. Si se soltó fuera de la lámina, aquí no se ha sabido.
      if (gesto.current?.llevando === true) return;
      vieneDeSoltar.current = false;
      const elemento =
        evento.target instanceof Element ? evento.target.closest<HTMLElement>('[data-nombre]') : null;
      const nombre = elemento?.dataset['nombre'];
      if (actuar === null || evento.button !== 0 || elemento === null || nombre === undefined) return;
      // El libro pasa la página con el mismo gesto: este ya tiene dueño.
      evento.preventDefault();
      elemento.focus({ preventScroll: true });
      gesto.current = {
        nombre,
        elemento,
        dedo: evento.pointerId,
        x: evento.clientX,
        y: evento.clientY,
        llevando: false,
      };
    },
    onPointerMove: ({ currentTarget: marco, pointerId, clientX, clientY }: PointerEvent<HTMLDivElement>) => {
      const suyo = gesto.current;
      if (suyo?.dedo !== pointerId) return;
      const [x, y] = [clientX - suyo.x, clientY - suyo.y];
      if (!suyo.llevando) {
        if (Math.hypot(x, y) < TEMBLOR) return;
        suyo.llevando = true;
        suyo.elemento.setAttribute('data-en-la-mano', '');
        marco.setPointerCapture(pointerId);
      }
      suyo.elemento.style.transform = `translate(${x}px, ${y}px)`;
      senalar(marco, casillaDe(marco, suyo.elemento));
    },
    onPointerUp: ({ currentTarget: marco, pointerId }: PointerEvent<HTMLDivElement>) => {
      const suyo = gesto.current;
      if (suyo?.dedo !== pointerId) return;
      gesto.current = null;
      if (!suyo.llevando) return;
      vieneDeSoltar.current = true;
      senalar(marco, null);
      const casilla = casillaDe(marco, suyo.elemento);
      const salida = estado.inicial.particulas.find(({ nombre }) => nombre === suyo.nombre)?.x;
      if (casilla === null || (estado.t === 0 && casilla === salida)) {
        posar(suyo.elemento, { deGolpe: false });
        return;
      }
      soltada.current = suyo.elemento;
      actuar?.({ tipo: 'poner', nombre: suyo.nombre, casilla });
    },
    onPointerCancel: ({ currentTarget: marco, pointerId }: PointerEvent<HTMLDivElement>) => {
      const suyo = gesto.current;
      if (suyo?.dedo !== pointerId) return;
      gesto.current = null;
      senalar(marco, null);
      posar(suyo.elemento, { deGolpe: false });
    },
    /** Soltarla no es tocarla: no se abre su nota. */
    onClickCapture: (evento: MouseEvent<HTMLDivElement>) => {
      if (!vieneDeSoltar.current) return;
      vieneDeSoltar.current = false;
      evento.stopPropagation();
    },
    /** Mayúsculas y una flecha hacen lo mismo que la mano. */
    onKeyDown: (evento: KeyboardEvent<HTMLDivElement>) => {
      const { target, key, shiftKey } = evento;
      if (actuar === null || !shiftKey || !(target instanceof Element)) return;
      const nombre = target.closest<HTMLElement>('[data-nombre]')?.dataset['nombre'];
      // Como con la mano: se mueve desde donde se la ve, que no siempre es de donde salió.
      const particula = estado.ahora.particulas.find((una) => una.nombre === nombre);
      if (nombre === undefined || particula === undefined) return;
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const casilla = alLado(particula.x, key === 'ArrowLeft' ? -1 : 1, estado.ahora.ancho);
        if (casilla !== particula.x) actuar({ tipo: 'poner', nombre, casilla });
      } else if (key === 'ArrowUp' || key === 'ArrowDown') actuar({ tipo: 'girar', nombre });
      else return;
      evento.preventDefault();
      evento.stopPropagation();
    },
  };
}

function CajaDibujada({
  estado,
  pieza,
  actuar,
  conRepisa,
}: Pick<Props, 'estado' | 'pieza' | 'actuar'> & {
  /** Si hace falta un sitio para las que se salgan. */
  readonly conRepisa: boolean;
}) {
  const mano = useMano({ estado, actuar });
  const { ahora, rebote, conjetura } = estado;
  const quitada = rebote ? undefined : '';
  return (
    <div className="caja-papel__marco" {...mano}>
      <div className="caja-papel__caja" {...pieza('caja')}>
        <span className="caja-papel__pared" data-lado="izquierda" data-quitada={quitada} aria-hidden="true" />
        <span className="caja-papel__pared" data-lado="derecha" data-quitada={quitada} aria-hidden="true" />
        {Array.from({ length: ahora.ancho }, (_, casilla) => (
          <div
            key={casilla}
            className="caja-papel__casilla"
            data-casilla={casilla}
            data-impar={conjetura === 'bandos' && casilla % 2 === 1 ? '' : undefined}
            style={{ gridColumn: casilla + 1 }}
            {...pieza(`casilla-${casilla}`)}
          >
            {casilla}
          </div>
        ))}
        {conRepisa && <i className="caja-papel__repisa">fuera de la caja</i>}
        {ahora.particulas.map((particula) => (
          <ParticulaDibujada
            key={particula.nombre}
            particula={particula}
            caja={ahora}
            seCoge={actuar !== null}
            pieza={pieza}
          />
        ))}
      </div>
    </div>
  );
}

function ParticulaDibujada({
  particula,
  caja: { ancho, particulas },
  seCoge,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly particula: Particula;
  readonly caja: Caja;
  readonly seCoge: boolean;
}) {
  const { nombre, x, v } = particula;
  const sitio: Medidas<'--nivel' | '--juntas'> = {
    gridColumn: columnaDe(particulas, particula, ancho),
    '--nivel': nivelDe(particulas, particula, ancho),
    '--juntas': cuantasJuntas(particulas, particula, ancho),
  };
  return (
    <div
      className="caja-papel__particula"
      data-nombre={nombre}
      data-hacia={v > 0 ? 'derecha' : 'izquierda'}
      data-fuera={estaDentro(x, ancho) ? undefined : ''}
      data-se-coge={seCoge ? '' : undefined}
      aria-keyshortcuts={seCoge ? 'Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp' : undefined}
      style={sitio}
      {...pieza(idDeParticula(nombre))}
    >
      <span className="caja-papel__disco">{nombre}</span>
    </div>
  );
}

function Flecha({ v }: Pick<Particula, 'v'>) {
  return (
    <svg
      className="caja-papel__flecha"
      viewBox="0 0 24 12"
      aria-hidden="true"
      data-hacia={v > 0 ? 'derecha' : 'izquierda'}
    >
      <path d="M2 6.3C8 5.6 14 6.4 21 6M16.4 2.2C18 4 19.6 5.2 21.4 6 19.4 7 17.8 8.2 16.8 10" />
    </svg>
  );
}

/** Los ocho números que hay que dejar escritos para que otro pueda seguir. */
function Nota({ estado: { ahora, t }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const medidas: Medidas<'--cuantas'> = { '--cuantas': ahora.particulas.length };
  return (
    <div className="caja-papel__nota" style={medidas}>
      <span className="caja-papel__entera" {...pieza('nota')}>{`t = ${t}`}</span>
      <i>x</i>
      <i>v</i>
      {ahora.particulas.map(({ nombre, x, v }) => (
        <div key={nombre} className="caja-papel__apunte" data-de={nombre}>
          <b>{nombre}</b>
          <span data-valor {...pieza(`${idDeParticula(nombre)}/x`)}>
            {escribirNumero(x)}
          </span>
          <span className="caja-papel__sentido" data-valor {...pieza(`${idDeParticula(nombre)}/v`)}>
            {conSigno(v)}
            <Flecha v={v} />
          </span>
        </div>
      ))}
    </div>
  );
}

/** Las letras de una fila: una `o` donde hay alguna, y subrayada si hay más de una. */
function Letras({ caja, conNombres = false }: { readonly caja: Caja; readonly conNombres?: boolean }) {
  return Array.from(dibujar(caja), (letra, casilla) => {
    const aqui = caja.particulas.filter(({ x }) => x === casilla).map(({ nombre }) => nombre);
    return (
      <span
        key={casilla}
        className="caja-papel__letra"
        style={{ gridColumn: casilla + 2 }}
        data-de={aqui.includes('A') ? 'A' : undefined}
        data-vacia={aqui.length === 0 ? '' : undefined}
        data-varias={aqui.length > 1 ? '' : undefined}
      >
        {conNombres && aqui.length > 0 ? aqui.join('') : letra}
      </span>
    );
  });
}

/** Un lápiz apoyado en el renglón que toca escribir. */
function Lapiz() {
  return (
    <svg className="caja-papel__lapiz" viewBox="0 0 132 14" aria-hidden="true">
      <path className="caja-papel__madera" d="M1 7 16 2.2V11.8Z" />
      <path className="caja-papel__mina" d="M1 7 6 5.4V8.6Z" />
      <path className="caja-papel__barniz" d="M16 2.2H112V11.8H16Z" />
      <path className="caja-papel__arista" d="M16 5.4H112M16 8.6H112" />
      <path className="caja-papel__virola" d="M112 1.8H119V12.2H112ZM114.3 1.8V12.2M116.6 1.8V12.2" />
      <path
        className="caja-papel__goma"
        d="M119 2.4H126.5C129.5 2.4 131 4.4 131 7S129.5 11.6 126.5 11.6H119Z"
      />
    </svg>
  );
}

/** El lápiz ocupa dos filas en blanco. En una sola no se acierta con el dedo. */
const FILAS_DEL_LAPIZ = 2;

function Hoja({ estado, pieza, actuar, pasos }: Props) {
  const filas = hojaDe(estado);
  const { t, ahora } = estado;
  const { enBlanco } = filasDeLaHoja(t, pasos);
  const seEscribe = actuar !== null && enBlanco > 0;
  /** La que se acaba de escribir y, debajo, la que toca. */
  const hoja = useAsomar<HTMLDivElement>('[data-toca]', t);
  /** De quién se dibuja el camino: el de A siempre, y el de la que el lector esté mirando. */
  const seSigue = (nombre: string): boolean =>
    nombre === 'A' ||
    ['', '/x', '/v'].some((parte) => {
      const suya = pieza(`${idDeParticula(nombre)}${parte}`);
      return suya['data-elegida'] !== undefined || suya['data-senalada'] !== undefined;
    });
  return (
    <div ref={hoja} className="caja-papel__hoja banco__desliza" {...pieza('hoja')}>
      {filas.map((caja, fila) => {
        const previa = filas[fila - 1];
        return (
          <div
            key={fila}
            className="caja-papel__fila"
            data-toca={fila === t && enBlanco === 0 ? '' : undefined}
          >
            {previa !== undefined && (
              <svg
                className="caja-papel__caminos"
                viewBox={`0 0 ${ahora.ancho} 1`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {caja.particulas.map((una, i) => {
                  const antes = previa.particulas[i];
                  const trazo =
                    antes !== undefined && seSigue(una.nombre) ? camino(antes, una, ahora.ancho) : null;
                  return trazo === null ? null : <path key={una.nombre} data-de={una.nombre} d={trazo} />;
                })}
              </svg>
            )}
            <span className="caja-papel__renglon caja-papel__entera" {...pieza(`hoja/t-${fila}`)}>
              {fila}
            </span>
            <Letras caja={caja} />
          </div>
        );
      })}
      {seEscribe && (
        <button
          key={t + 1}
          type="button"
          className="caja-papel__siguiente"
          data-toca=""
          onClick={() => {
            actuar({ tipo: 'paso' });
          }}
        >
          <span className="solo-lector">{`Escribe la fila de t = ${t + 1}`}</span>
          <span className="caja-papel__renglon" aria-hidden="true">
            {t + 1}
          </span>
          <Lapiz />
          {enBlanco > 1 && (
            <span className="caja-papel__renglon" aria-hidden="true">
              {t + 2}
            </span>
          )}
        </button>
      )}
      {Array.from({ length: enBlanco }, (_, lugar) =>
        seEscribe && lugar < FILAS_DEL_LAPIZ ? null : (
          <div
            key={t + 1 + lugar}
            className="caja-papel__fila"
            aria-hidden="true"
            data-en-blanco=""
            data-toca={lugar === 0 ? '' : undefined}
          >
            <span className="caja-papel__renglon">{t + 1 + lugar}</span>
          </div>
        ),
      )}
    </div>
  );
}

/** Los números de cada una, en un renglón: es de lo que habla la frase. */
function Numeros({ estado: { ahora }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <p className="caja-papel__numeros">
      <i>x, v</i>
      {ahora.particulas.map(({ nombre, x, v }) => (
        <span key={nombre} data-de={nombre}>
          <b>{nombre}</b>
          <span data-valor {...pieza(`${idDeParticula(nombre)}/x`)}>
            {escribirNumero(x)}
          </span>
          <span data-valor {...pieza(`${idDeParticula(nombre)}/v`)}>
            {conSigno(v)}
          </span>
        </span>
      ))}
    </p>
  );
}

const PRUEBAS = [
  { id: 'frase/empezar', nombre: 'Vale al empezar' },
  { id: 'frase/conservar', nombre: 'Cada paso la conserva' },
  { id: 'frase/bastar', nombre: 'Con ella basta para A' },
] as const;

/** Lo que ha salido de cada prueba y los estados que enseña la última que se ha hecho. */
function pruebasDe({ probados, ...estado }: Props['estado']) {
  const examen = probados === 0 ? null : examenDe({ probados, ...estado });
  if (examen === null) return { pasa: [], casos: [] };
  const { contraejemplo, juntaAA } = examen;
  const pasa = [examen.valeAlEmpezar, contraejemplo === null, examen.basta].slice(0, probados);
  if (probados === PASOS_DE_LA_PRUEBA && juntaAA !== null)
    return { pasa, casos: [{ rotulo: 'la cumple, y A no está sola', caja: juntaAA }] };
  const casos =
    probados < 2 || contraejemplo === null
      ? []
      : [
          { rotulo: 'cumple la frase', caja: contraejemplo.antes },
          { rotulo: 'un paso después ya no', caja: contraejemplo.despues },
        ];
  return { pasa, casos };
}

function Frase({
  estado,
  conjetura,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly conjetura: IdConjetura }) {
  const { pasa, casos } = pruebasDe(estado);
  return (
    <>
      <p className="caja-papel__frase" {...pieza('frase')}>
        «{CONJETURAS[conjetura].texto}»
      </p>
      <ol className="caja-papel__pruebas">
        {PRUEBAS.map(({ id, nombre }, lugar) => {
          const suya = pasa[lugar];
          return (
            <li key={id}>
              <div className="caja-papel__prueba" {...pieza(id)}>
                <span>{nombre}</span>
                <b data-pasa={suya}>{suya === undefined ? '' : suya ? 'sí' : 'no'}</b>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="caja-papel__casos">
        {casos.map(({ rotulo, caja }) => (
          <div key={rotulo} className="caja-papel__caso">
            <Letras caja={caja} conNombres />
            <span className="caja-papel__rotulo">{rotulo}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function Vista(props: Props) {
  const { estado, pieza, escena, pasos } = props;
  const { rebote, conjetura, probados, ahora } = estado;
  /** Si no cabe todo, al hacer una prueba se ve lo que ha salido. */
  const lamina = useAsomar<HTMLDivElement>('.caja-papel__casos', probados === 0 ? null : probados);
  const medidas: Medidas<'--columnas' | '--visibles'> = {
    '--columnas': ahora.ancho,
    '--visibles': filasDeLaHoja(estado.t, pasos).visibles,
  };
  // En las dos historias, aunque con rebote no se salga ninguna: si no, no se pueden mirar a la par.
  const conRepisa = escena === 'sin-rebote';
  return (
    <div
      ref={lamina}
      className="caja-papel banco__desliza"
      data-con={conjetura === null ? 'hoja' : 'frase'}
      data-con-repisa={conRepisa ? '' : undefined}
      style={medidas}
    >
      <p className="caja-papel__regla" {...pieza('regla')}>
        De <i>x</i> pasa a <i>x</i> + <i>v</i>
        {rebote ? '. Si cae fuera, da la vuelta.' : ', haya casilla o no.'}
      </p>
      <CajaDibujada {...props} conRepisa={conRepisa} />
      {conjetura === null ? (
        <>
          <Nota estado={estado} pieza={pieza} />
          <div className="caja-papel__hueco">
            <Hoja {...props} />
          </div>
        </>
      ) : (
        <>
          <Numeros estado={estado} pieza={pieza} />
          <Frase estado={estado} conjetura={conjetura} pieza={pieza} />
        </>
      )}
    </div>
  );
}

export default registrarVista(mesaDeLaCaja, {
  Vista,
  // La regla se ve: la velocidad de cada una va hasta su posición y se le suma.
  viajes: ({ sucesos, estado }) =>
    sucesos.some(({ tipo }) => tipo === 'avanzan')
      ? estado.ahora.particulas.map(({ nombre, v }) => ({
          desde: `${idDeParticula(nombre)}/v`,
          hacia: `${idDeParticula(nombre)}/x`,
          que: conSigno(v),
          tramo: [0.45, 0.9],
        }))
      : [],
  // Mover una se hace con la mano. Para darle la vuelta no hay un gesto que se adivine.
  acciones: ({ conjetura, inicial }) =>
    conjetura === null ? inicial.particulas.map(({ nombre }) => ({ tipo: 'girar', nombre })) : [],
  ajustes: [
    {
      clase: 'elegir',
      id: 'frase',
      rotulo: 'La frase que se pone a prueba',
      opciones: IDS_DE_CONJETURA.map((id) => ({ valor: id, rotulo: CONJETURAS[id].texto })),
      leer: ({ conjetura }) => conjetura ?? '',
      poner: (configuracion, valor) => ({
        ...configuracion,
        conjetura: IDS_DE_CONJETURA.find((id) => id === valor) ?? configuracion.conjetura,
      }),
    },
  ],
  ajustables: ['tu-invariante'],
});
