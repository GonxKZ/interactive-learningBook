/**
 * La CPU mínima. Arriba, las dieciséis tarjetas de la memoria; debajo, los registros, la ALU y los mandos. Un cable
 * lleno es lo que va a pasar cuando suba el reloj. La ALU se abre, y dentro cada cifra, y dentro cada puerta.
 */
import { useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { ciclo, MANDOS_SUELTOS } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { Mandos } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { circuitoDe } from '#dominio/instrumentos/ins-cpu-minima/circuito.ts';
import { mesaDeLaCpuMinima } from '#dominio/instrumentos/ins-cpu-minima/instrumento.ts';
import { calculoDeAhora, mandosAhora } from '#dominio/instrumentos/ins-cpu-minima/motor.ts';
import type { HaPasado, Suceso } from '#dominio/instrumentos/ins-cpu-minima/motor.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { Dentro } from '../ins-mesa-de-puertas/Dentro.tsx';
import { Hoja, Lineas, useHojas } from '../ins-mesa-de-puertas/Hoja.tsx';
import type { Modo } from '../ins-mesa-de-puertas/Hoja.tsx';
import type { Medidas } from '../ins-mesa-de-puertas/medidas.ts';
import { mirar } from '../ins-mesa-de-puertas/mirada.ts';
import { padreDe } from '#dominio/instrumentos/ins-mesa-de-puertas/nombres.ts';
import { planoDe } from '../ins-mesa-de-puertas/planos.ts';
import { ALTO_DE_LA_ALU, Alu, ANCHO_DE_LA_ALU } from './Alu.tsx';
import { Cables } from './Cables.tsx';
import { SIN_USO, usoDe, viajesDe } from './caminos.ts';
import { Celda } from './Celda.tsx';
import { Fichero, Memoria } from './Memoria.tsx';
import { Panel } from './Panel.tsx';
import { altoDeLaPlaca, ANCHO } from './placa.ts';
import { Registros } from './Registros.tsx';

type Props = PropsDeVista<typeof mesaDeLaCpuMinima>;

/** La letra más pequeña que se lee es de once píxeles, y el dibujo más estrecho, de 236. */
const LETRA = 14.9;

const ciclosDe = (sucesos: readonly Suceso[]): readonly HaPasado[] =>
  sucesos.filter((suceso) => suceso.tipo === 'ciclo');

/** Una cifra de la ALU, de `alu/cifra-3` en adelante: su lugar, y lo que hay que abrir dentro de ella. */
function dentroDeUnaCifra(ruta: string): { readonly lugar: number; readonly dentro: string } | null {
  const partes = /^alu\/cifra-(\d)(?:\/(.+))?$/u.exec(ruta);
  return partes === null ? null : { lugar: Number(partes[1]), dentro: partes[2] ?? '' };
}

interface PropsDeAbierta extends Pick<Props, 'estado' | 'anterior' | 'pieza' | 'actuar'> {
  readonly ruta: string;
  readonly modo: Modo;
  readonly alCerrar: () => void;
  readonly alAbrir: (ruta: string) => void;
}

/** La hoja que está levantada: una tarjeta, la ALU, una de sus cifras o algo de dentro de una cifra. */
function Abierta({
  estado,
  anterior,
  pieza,
  actuar,
  ruta,
  modo,
  alCerrar,
  alAbrir,
}: PropsDeAbierta): ReactNode {
  const { maquina } = estado;
  const calculo = calculoDeAhora(estado);
  const cifra = dentroDeUnaCifra(ruta);
  const comun = { ruta, modo, pieza, alCerrar };
  if (cifra !== null) {
    const { lugar, dentro } = cifra;
    const suya = calculo.cifras[lugar];
    if (suya === undefined) return null;
    const id = `alu/cifra-${lugar}`;
    const antes = anterior === null ? null : calculoDeAhora(anterior);
    const previa = antes?.cifras[lugar];
    const circuito = circuitoDe(suya.entran, calculo.operacion);
    const previo = antes === null || previa === undefined ? null : circuitoDe(previa.entran, antes.operacion);
    const conPrefijo = (suyo: string): string => (suyo === '' ? id : `${id}/${suyo}`);
    const viva = mesaDeLaCpuMinima.motor.examinar(estado, ruta);
    return (
      <Dentro
        mirada={mirar(circuito, previo)}
        anterior={previo}
        ruta={dentro}
        modo={modo}
        rotulo={{ nombre: viva?.nombre ?? ruta, valor: viva?.valor ?? '' }}
        sinPalancas
        pieza={(suyo) => pieza(conPrefijo(suyo))}
        planoDe={(tablero, opciones) => planoDe(tablero, circuito, opciones)}
        poner={null}
        alCerrar={alCerrar}
        alAbrir={(suyo) => {
          alAbrir(conPrefijo(suyo));
        }}
      />
    );
  }
  if (ruta === 'alu')
    return (
      <Hoja
        {...comun}
        nombre="ALU"
        valor={String(calculo.resultado)}
        medidas={{ '--ancho': ANCHO_DE_LA_ALU, '--alto': ALTO_DE_LA_ALU, '--letra': 14.4 }}
      >
        <div className="puertas__plano">
          <Alu
            cifras={calculo.cifras}
            acumulador={maquina.acumulador}
            dato={maquina.dato}
            resultado={calculo.resultado}
            pieza={pieza}
            alAbrir={alAbrir}
          />
        </div>
      </Hoja>
    );
  const celda = Number(ruta.slice('memoria/celda-'.length));
  const numero = maquina.memoria[celda] ?? 0;
  return (
    <Hoja
      {...comun}
      nombre={`Celda ${celda}`}
      valor={String(numero)}
      medidas={{ '--ancho': 290, '--alto': 178, '--letra': LETRA }}
    >
      <Celda
        celda={celda}
        numero={numero}
        escribir={
          actuar === null
            ? null
            : (valor) => {
                actuar({ tipo: 'escribe', celda, valor });
              }
        }
      />
    </Hoja>
  );
}

function Vista({ estado, anterior, sucesos, paso, medio, pieza, relacion, actuar }: Props) {
  const { maquina, aMano } = estado;
  const [puestos, poner] = useState<Mandos>(MANDOS_SUELTOS);
  const { raiz, abierta, levantar, cerrar } = useHojas(() => true);

  // Impresa, la máquina que se lleva a mano enseña los mandos con los que sale.
  const mandos = aMano && medio === 'pantalla' ? puestos : mandosAhora(estado);
  const ahora = usoDe(maquina, mandos, aMano);
  const ciclos = ciclosDe(sucesos);
  const ultimo = ciclos.at(-1);
  const antes = ultimo === undefined ? SIN_USO : usoDe(ultimo.antes, ultimo.mandos, ultimo.aMano);

  const alternar = (ruta: string): void => {
    if (ruta === abierta?.ruta) cerrar();
    else levantar(ruta);
  };
  const bajar = (): void => {
    const padre = abierta === null || !abierta.ruta.startsWith('alu/') ? null : padreDe(abierta.ruta);
    if (padre === null) cerrar();
    else levantar(padre);
  };
  const pulsar = (): void => {
    if (actuar === null) return;
    actuar({ tipo: 'a-mano', mandos: puestos });
    // Si con esos mandos no se podía hacer nada, se quedan como están para corregirlos.
    if (ciclo(maquina, puestos).problema === null) poner(MANDOS_SUELTOS);
  };
  const alTeclear = (evento: KeyboardEvent<HTMLDivElement>): void => {
    if (evento.key !== 'Escape' || abierta === null) return;
    bajar();
    evento.preventDefault();
    evento.stopPropagation();
  };
  const tocarTarjeta = (celda: number): void => {
    if (!aMano) {
      alternar(`memoria/celda-${celda}`);
      return;
    }
    if (actuar !== null) poner({ ...puestos, direccion: puestos.direccion === celda ? null : celda });
  };

  const alto = altoDeLaPlaca(aMano);
  const medidas: Medidas = {
    '--ancho': ANCHO,
    '--alto': alto,
    '--letra': LETRA,
    '--t': ciclos.length === 0 ? 1 : `clamp(0, calc(var(--paso, ${paso}) - ${Math.max(0, paso - 1)}), 1)`,
    ...(abierta !== null && { '--cabe': `${abierta.alto}px` }),
  };
  return (
    <div
      ref={raiz}
      className="puertas cpu"
      style={medidas}
      data-con-cajas=""
      data-abierta={abierta?.modo}
      onKeyDown={alTeclear}
    >
      <div className="puertas__campo banco__desliza">
        <div className="puertas__mesa">
          <div className="puertas__plano cpu__placa">
            <svg className="puertas__dibujo" viewBox={`0 0 ${ANCHO} ${alto}`}>
              <Fichero />
              <Cables antes={antes} ahora={ahora} relacion={relacion} />
              <Memoria
                maquina={maquina}
                mirada={ahora.celda}
                pieza={pieza}
                alTocar={medio === 'papel' ? null : tocarTarjeta}
                abierta={abierta?.ruta ?? null}
                aMano={aMano}
              />
              <Registros
                maquina={maquina}
                mandos={mandos}
                pieza={pieza}
                alAbrir={medio === 'papel' ? null : alternar}
                abierta={abierta?.ruta ?? null}
              />
            </svg>
            <Panel
              mandos={mandos}
              fase={maquina.fase}
              pieza={pieza}
              aMano={aMano}
              mover={aMano && actuar !== null ? poner : null}
              alPulsar={pulsar}
            />
          </div>
        </div>
      </div>
      {abierta?.modo === 'lupa' && <Lineas ruta={abierta.ruta} />}
      {abierta !== null && (
        <Abierta
          key={abierta.ruta}
          estado={estado}
          anterior={anterior}
          pieza={pieza}
          actuar={actuar}
          ruta={abierta.ruta}
          modo={abierta.modo}
          alCerrar={bajar}
          alAbrir={levantar}
        />
      )}
    </div>
  );
}

const DENTRO_DE_LA_ALU = /^alu\/./u;

export default registrarVista(mesaDeLaCpuMinima, {
  Vista,
  guardadaEn: (id) => (DENTRO_DE_LA_ALU.test(id) ? padreDe(id) : null),
  viajes: ({ sucesos }) => {
    const ciclos = ciclosDe(sucesos);
    return ciclos.flatMap((uno, lugar) => viajesDe(uno, [lugar, ciclos.length]));
  },
});
