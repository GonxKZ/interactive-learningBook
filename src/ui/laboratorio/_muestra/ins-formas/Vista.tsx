import type { PropsDeVista } from '../../vista.ts';
import { registrarVista } from '../../vista.ts';
import { Arbol } from '#ui/instrumentos/formas/Arbol.tsx';
import type { NodoDeArbol } from '#ui/instrumentos/formas/arbol.ts';
import { Barras } from '#ui/instrumentos/formas/Barras.tsx';
import { Carriles } from '#ui/instrumentos/formas/Carriles.tsx';
import { Celdas } from '#ui/instrumentos/formas/Celdas.tsx';
import type { Marca } from '#ui/instrumentos/formas/comun.ts';
import { Cede, Dibujo, Frase, Zona, Zonas } from '#ui/instrumentos/formas/Dibujo.tsx';
import { Grafica } from '#ui/instrumentos/formas/Grafica.tsx';
import { Grafo } from '#ui/instrumentos/formas/Grafo.tsx';
import { Listado } from '#ui/instrumentos/formas/Listado.tsx';
import { Pila } from '#ui/instrumentos/formas/Pila.tsx';
import { Valores } from '#ui/instrumentos/formas/Valores.tsx';
import {
  ARBOL,
  descartados,
  encontrado,
  enLaFase,
  LISTA,
  mesaDeFormas,
  MIRADAS,
  mirados,
  PASOS_DE_FASE,
  RENGLONES,
  renglonDe,
  ultimaMirada,
  veniaDe,
  vistoEn,
} from './mesa.ts';
import type { Estado, Rama } from './mesa.ts';

type Props = PropsDeVista<typeof mesaDeFormas>;

const marcaDe = (estado: Estado, lugar: number): Marca | undefined => {
  if (lugar === ultimaMirada(estado)) return 'activa';
  if (estado.miradas.includes(lugar)) return 'usada';
  return lugar < estado.desde || lugar > estado.hasta ? 'apagada' : undefined;
};

const EnLaLista = ({ estado, paso, pieza }: Props) => (
  <Dibujo paso={paso}>
    <Celdas
      celdas={LISTA.map((numero, lugar) => ({
        id: `lista/${lugar}`,
        texto: String(numero),
        debajo: String(lugar),
        marca: marcaDe(estado, lugar),
      }))}
      cifras={2}
      senales={[
        { id: 'desde', texto: 'desde', en: estado.desde },
        { id: 'hasta', texto: 'hasta', en: estado.hasta },
      ]}
      senalesALaVez={2}
      pieza={pieza}
    />
    <Valores
      valores={[
        { id: 'buscado', nombre: 'Se busca', valor: String(estado.buscado) },
        {
          id: 'quedan',
          nombre: 'Quedan',
          valor: String(encontrado(estado) ? 1 : estado.hasta - estado.desde + 1),
        },
      ]}
      letras={10}
      pieza={pieza}
    />
    <Cede>
      <Listado renglones={RENGLONES} actual={renglonDe(estado)} numeros pieza={pieza} />
    </Cede>
  </Dibujo>
);

const nodoDe = (estado: Estado, { lugar, menores, mayores }: Rama, rama?: string): NodoDeArbol => ({
  id: `nodo/${lugar}`,
  texto: String(vistoEn(lugar)),
  marca: marcaDe(estado, lugar),
  ...(rama !== undefined && { rama }),
  hijos: [
    ...(menores === null ? [] : [nodoDe(estado, menores, '<')]),
    ...(mayores === null ? [] : [nodoDe(estado, mayores, '>')]),
  ],
});

const EnElArbol = ({ estado, paso, pieza, relacion }: Props) => (
  <Dibujo paso={paso}>
    <Cede minimo={6}>
      <Arbol
        raices={ARBOL === null ? [] : [nodoDe(estado, ARBOL)]}
        cifras={2}
        pieza={pieza}
        relacion={relacion}
      />
    </Cede>
    <Zona titulo="Comparados">
      <Pila
        cajas={estado.miradas.map((lugar, orden) => ({
          id: `mirada/${orden}`,
          nombre: `${orden + 1}.º`,
          valor: String(vistoEn(lugar)),
          marca: orden === estado.miradas.length - 1 ? 'usada' : undefined,
        }))}
        sitio={MIRADAS}
        pieza={pieza}
      />
    </Zona>
  </Dibujo>
);

const MANERAS = [
  { cual: 'mitades', nombre: 'Por mitades' },
  { cual: 'una', nombre: 'De una en una' },
] as const;

const EnElTiempo = ({ estado, paso, pieza }: Props) => (
  <Dibujo paso={paso}>
    <Zona titulo="Qué mira cada uno">
      <Carriles
        carriles={MANERAS.map(({ cual, nombre }) => ({
          id: `carril/${cual}`,
          nombre,
          tramos: Array.from({ length: mirados(estado, cual) }, (_, orden) => ({
            desde: orden,
            hasta: orden + 1,
            texto: String(cual === 'una' ? vistoEn(orden) : vistoEn(estado.miradas[orden] ?? 0)),
            marca: orden === mirados(estado, cual) - 1 ? 'activa' : 'usada',
          })),
        }))}
        hasta={MIRADAS}
        ahora={estado.miradas.length}
        pieza={pieza}
      />
    </Zona>
    <Zona titulo="Descartados, de quince">
      <Barras
        barras={MANERAS.map(({ cual, nombre }) => ({
          ...{ id: `barra/${cual}`, nombre, mide: descartados(estado, cual) },
          escrito: String(descartados(estado, cual)),
        }))}
        tope={LISTA.length}
        escritos={2}
        pieza={pieza}
      />
    </Zona>
    <Frase>
      {encontrado(estado) ? 'Por mitades ya lo ha encontrado.' : 'Ninguno lo ha encontrado todavía.'}
    </Frase>
  </Dibujo>
);

const FASES = [
  { cual: 'mira', texto: 'mirar', x: 0.5, y: 0 },
  { cual: 'es', texto: 'igual', x: 0.5, y: 0.55 },
  { cual: 'menores', texto: 'menor', x: 0, y: 1 },
  { cual: 'mayores', texto: 'mayor', x: 1, y: 1 },
] as const;

const LARGOS = [1, 2, 4, 8, 16, 32, 64];

const EnLasCurvas = ({ estado, paso, pieza, relacion }: Props) => (
  <Dibujo paso={paso}>
    <Zonas ancho={14}>
      <Grafo
        nodos={FASES.map(({ cual, texto, x, y }) => ({
          ...{ id: `fase/${cual}`, texto, x, y },
          marca: enLaFase(estado, cual) ? 'activa' : undefined,
        }))}
        aristas={PASOS_DE_FASE.map(({ desde, hacia }) => ({
          desde: `fase/${desde}`,
          hacia: `fase/${hacia}`,
          texto: desde === hacia ? 'otra vez' : undefined,
          dirigida: true,
          marca: veniaDe(estado) === desde && enLaFase(estado, hacia) ? 'activa' : undefined,
        }))}
        cifras={5}
        pieza={pieza}
        relacion={relacion}
      />
      <Grafica
        series={[
          {
            id: 'curva/mitades',
            nombre: 'Por mitades',
            puntos: LARGOS.map((largo) => [largo, Math.floor(Math.log2(largo)) + 1]),
          },
          { id: 'curva/una', nombre: 'De una en una', puntos: LARGOS.map((largo) => [largo, largo]) },
        ]}
        ejeX={{
          nombre: 'Largo de la lista',
          desde: 1,
          hasta: 64,
          multiplica: true,
          base: 2,
          escribir: String,
        }}
        ejeY={{ nombre: 'Miradas', desde: 0, hasta: 64, escribir: String }}
        punto={{
          id: 'punto',
          x: LISTA.length,
          y: estado.miradas.length,
          texto: `${estado.miradas.length} de ${MIRADAS}`,
        }}
        letrasDeY={2}
        pieza={pieza}
      />
    </Zonas>
  </Dibujo>
);

const DIBUJOS = { casillas: EnLaLista, arbol: EnElArbol, tiempo: EnElTiempo, curvas: EnLasCurvas };

function Vista(props: Props) {
  const Suyo = DIBUJOS[props.estado.dibujo];
  return <Suyo {...props} />;
}

export default registrarVista(mesaDeFormas, { Vista });
