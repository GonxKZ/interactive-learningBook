/**
 * La hoja de una mesa: los momentos de sus escenas dibujados uno debajo de otro, con el estilo del libro. Sirve
 * para medirlos en Chrome (`pruebas/navegador/vistas.navegador.ts`) y para verlos todos de un vistazo.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { crearExaminador } from '#aplicacion/laboratorio/examen.ts';
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import huecos from '#ui/estilo/huecos.css?inline';
import letra from '#ui/estilo/letra.css?inline';
import lineas from '#ui/estilo/lineas.css?inline';
import prosa from '#ui/estilo/prosa.css?inline';
import tokens from '#ui/estilo/tokens.css?inline';
import papel from '#ui/libro/papel/papel.css?inline';
import { repartir, SIN_ATENCION } from '../atributos.ts';
import banco from '../banco.css?inline';
import { hojaDe } from '../estilos.ts';
import { enElPaso } from '../Lienzos.tsx';
import type { VistaRegistrada } from '../vista.ts';
import { cargarVista } from '../vistas.ts';
import { momentosDe } from './momentos.ts';
import { enTrozos } from './trozos.ts';

/** Estados que se miran en cada historia para elegir entre ellos. */
const ESTADOS = 60;

const DE_LA_HOJA = `
  body { margin: 0; background: var(--papel); color: var(--tinta); font: var(--cuerpo-prosa) / 1.6 var(--letra-prosa); }
  .hoja { box-sizing: border-box; max-inline-size: 56rem; margin-inline: auto; padding: var(--e4); }
  .hoja section { margin-block-end: var(--e7); }
  .hoja h1, .hoja h2 { font: 650 1.125rem / 1.3 var(--letra-interfaz); margin: 0 0 var(--e2); overflow-wrap: anywhere; }
  .hoja .mide-el-alto { position: absolute; visibility: hidden; inline-size: 0; block-size: var(--alto-de-dibujo); }
  @media screen { [data-medio='papel'] { display: none; } }
  @media print { [data-medio='pantalla'] { display: none; } section { break-inside: avoid; } }
`;

type Medio = 'pantalla' | 'papel';

interface MomentoDibujado {
  readonly historia: string;
  /** La escena compara dos historias, y a cada una le toca la mitad de la hoja. */
  readonly comparada: boolean;
  readonly paso: number;
  readonly lugar: string;
  /** Se pinta cuando se pide. Es lo que más tarda, y de una mesa grande casi siempre se quieren unos pocos. */
  readonly pintar: (medio: Medio) => string;
}

const sinHacerNada = (): void => undefined;

/** Los momentos en los que alguna pieza está de otra manera. */
function dibujar({ usar }: VistaRegistrada): readonly MomentoDibujado[] {
  return usar(({ motor, escenarios }, { Vista, acciones, guardadaEn }) => {
    const examinador = crearExaminador(motor);
    const distintos = new Map<string, MomentoDibujado>();
    for (const escena of escenarios) {
      const comparada = escena.comparar !== undefined;
      for (const { lugar, historia, instante } of momentosDe(
        motor,
        escena,
        (de) => acciones?.(de) ?? [],
        ESTADOS,
      )) {
        const { configuracion, estado, anterior, sucesos, paso, pasos } = instante;
        const piezas = examinador
          .todas(estado)
          .filter(({ id }) => (guardadaEn?.(id, estado) ?? null) === null)
          .map(({ explicacion: _, relaciones, ...pieza }) => ({
            ...pieza,
            relaciones: relaciones.map(({ tipo, hacia, enLamina, matiz }) => [tipo, hacia, enLamina, matiz]),
          }));
        const comoEsta = JSON.stringify([comparada, piezas]);
        if (distintos.has(comoEsta)) continue;
        const cual = distintos.size;
        const pintar = (medio: Medio): string => {
          const manda = medio === 'pantalla' ? sinHacerNada : null;
          const propiedades = {
            ...{ configuracion, estado, anterior, sucesos, paso, pasos, medio, escena: escena.id },
            ...repartir(examinador, instante, SIN_ATENCION, medio),
            ...{ actuar: manda, irA: manda },
          };
          const identifierPrefix = `${medio}-${cual}-`;
          return renderToStaticMarkup(createElement(Vista, propiedades), { identifierPrefix });
        };
        distintos.set(comoEsta, { historia, comparada, paso, lugar, pintar });
      }
    }
    return [...distintos.values()];
  });
}

/** El sitio que el banco le deja a un dibujo: la hoja entera o, si se comparan dos historias, una de sus mitades. */
function EnSuSitio({
  momento: { historia, comparada, paso, lugar },
  dibujo,
}: {
  readonly momento: MomentoDibujado;
  readonly dibujo: string;
}) {
  const dos = comparada ? '' : undefined;
  return (
    <div className="banco__historias" data-dos={dos}>
      <div className="banco__historia">
        <div
          className="banco__dibujo"
          data-momento={lugar}
          data-historia={historia}
          data-comparada={dos}
          style={enElPaso(paso)}
          dangerouslySetInnerHTML={{ __html: dibujo }}
        />
      </div>
      {comparada && <div className="banco__historia" />}
    </div>
  );
}

/**
 * Cada dibujo va en la misma hoja desplegada en que lo pone el banco, y dentro de la prosa, como en un capítulo: sus
 * reglas para las tablas, las listas y el código también llegan al dibujo.
 */
function Hoja({
  titulo,
  momentos,
}: {
  readonly titulo: string;
  readonly momentos: readonly MomentoDibujado[];
}) {
  return (
    <main className="hoja">
      <h1>{titulo}</h1>
      {momentos.map((momento) => (
        <section key={momento.lugar}>
          <h2>{momento.lugar}</h2>
          <div className="prosa">
            <div className="banco-marco" data-medio="pantalla">
              <div className="banco" data-dos={momento.comparada ? '' : undefined}>
                <div className="banco__hoja">
                  <span className="mide-el-alto" />
                  <EnSuSitio momento={momento} dibujo={momento.pintar('pantalla')} />
                </div>
              </div>
            </div>
            <div className="banco-marco" data-medio="papel">
              <EnSuSitio momento={momento} dibujo={momento.pintar('papel')} />
            </div>
          </div>
        </section>
      ))}
    </main>
  );
}

/** Las escenas de una mesa con dibujo, en el orden en que las da. */
export async function escenasDe(id: IdMotor): Promise<readonly string[]> {
  const registrada = await cargarVista(id);
  if (registrada === null) throw new Error(`«${id}» no tiene dibujo`);
  return registrada.usar(({ escenarios }) => escenarios.map((escena) => escena.id));
}

/** Momentos por página, si caben sin partir una historia. Con más, Chrome tarda minutos y le falta memoria. */
const POR_PAGINA = 200;

/** Lo que hay que mirar de una mesa. */
export interface PorMirar {
  readonly momentos: number;
  /** Todos los momentos, repartidos por el lugar que ocupan. */
  readonly trozos: readonly (readonly number[])[];
  /** Una página lista para guardarla, con los momentos que se pidan. Las letras se piden a `/fuentes/`. */
  readonly pagina: (cuales: readonly number[]) => string;
}

/** La última mesa. De una misma se piden varias páginas seguidas, y averiguar sus momentos tarda. */
let ultima: { readonly id: IdMotor; readonly suya: Promise<PorMirar> } | null = null;

async function preparar(id: IdMotor): Promise<PorMirar> {
  const registrada = await cargarVista(id);
  if (registrada === null) throw new Error(`«${id}» no tiene dibujo`);
  const momentos = dibujar(registrada);
  const estilos = [tokens, letra, huecos, lineas, prosa, papel, banco, (await hojaDe(id)) ?? '', DE_LA_HOJA];
  return {
    momentos: momentos.length,
    trozos: enTrozos(momentos, POR_PAGINA),
    pagina: (cuales) => {
      const suyos = cuales.flatMap((lugar) => momentos[lugar] ?? []);
      const cuerpo = renderToStaticMarkup(<Hoja titulo={registrada.ficha.titulo} momentos={suyos} />);
      return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${id}</title><style>${estilos.join('\n')}</style></head><body>${cuerpo}</body></html>`;
    },
  };
}

export function porMirar(id: IdMotor): Promise<PorMirar> {
  if (ultima?.id !== id) ultima = { id, suya: preparar(id) };
  return ultima.suya;
}

/** Una sola página con todos los momentos, o con los que se piden por el lugar que ocupan entre todos. */
export async function hojaDeMomentos(id: IdMotor, cuales?: ReadonlySet<number>): Promise<string> {
  const { momentos, pagina } = await porMirar(id);
  const todos = Array.from({ length: momentos }, (_, lugar) => lugar);
  return pagina(cuales === undefined ? todos : todos.filter((lugar) => cuales.has(lugar)));
}
