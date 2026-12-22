/** El motor de la mesa: reparte cada acción a la actividad que está en marcha y cuenta lo que ha pasado. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { valoresDe } from '../comun/deduccion.ts';
import { mismoValor } from '../comun/huecos.ts';
import { respuestasDe } from '../comun/superponer.ts';
import { casillasDe, colapsando, juntaDos } from './colapsar.ts';
import { encajando } from './encajar.ts';
import { estudioDe } from './hechos.ts';
import type { Accion, Configuracion, Estado, Maquina, Suceso } from './modelo.ts';

/** Ejecuta `usar` con la máquina que corresponde al estado, sin perder el tipo de ninguno de los dos. */
function conSuMaquina<Resultado>(
  estado: Estado,
  usar: <E extends Estado>(maquina: Maquina<E>, estado: E) => Resultado,
): Resultado {
  return estado.actividad === 'encajar' ? usar(encajando, estado) : usar(colapsando, estado);
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  return conSuMaquina<Transicion<Estado, Suceso>>(estado, (maquina, suyo) => {
    const aplicada = maquina.aplicar(suyo, accion);
    if (!aplicada.procede)
      return { estado, sucesos: [{ clase: 'rechazo', texto: aplicada.texto, piezas: [] }] };
    const cambiadas = [...new Set(aplicada.tocadas)].filter((id: IdPieza) =>
      haCambiado(maquina.examinar(suyo, id), maquina.examinar(aplicada.estado, id)),
    );
    return {
      estado: aplicada.estado,
      sucesos: [{ clase: 'hecho', texto: aplicada.texto, piezas: cambiadas }],
    };
  });
}

const candidatasDe = (estado: Estado) => {
  if (estado.actividad !== 'encajar') return [];
  const { linea } = estudioDe(estado);
  return linea.clase === 'deduccion' ? linea.candidatas : [];
};

export const motorDeDeduccion: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab05/deduccion',
  iniciar: (configuracion) =>
    configuracion.actividad === 'encajar'
      ? { ...configuracion, hechos: [] }
      : { ...configuracion, destapadas: [] },
  reducir,
  siguiente: (estado) => conSuMaquina(estado, (maquina, suyo) => maquina.siguiente(suyo)),
  describir: (accion, estado) => conSuMaquina(estado, (maquina, suyo) => maquina.describir(accion, suyo)),
  narrar: ({ texto, piezas }) => (piezas.length === 0 ? { texto } : { texto, piezas }),
  piezas: (estado) => conSuMaquina(estado, (maquina, suyo) => maquina.piezas(suyo)),
  examinar: (estado, id) => conSuMaquina(estado, (maquina, suyo) => maquina.examinar(suyo, id)),
  invariantes: [
    {
      nombre: 'nada ocurre antes que lo que necesita, ni dos veces',
      seCumple: (estado) => {
        if (estado.actividad !== 'encajar') return true;
        const { hechos } = estudioDe(estado);
        return (
          new Set(estado.hechos).size === estado.hechos.length &&
          estado.hechos.every((id, posicion) =>
            (hechos.find((uno) => uno.id === id)?.tras ?? []).every(
              (antes) => estado.hechos.indexOf(antes) !== -1 && estado.hechos.indexOf(antes) < posicion,
            ),
          )
        );
      },
    },
    {
      nombre: 'si la plantilla vale, todas las parejas han dicho lo mismo de cada hueco',
      seCumple: (estado) =>
        candidatasDe(estado).every((suya) => {
          if (suya.fallo !== null) return true;
          const valores = valoresDe(suya);
          return suya.parejas.every(({ puesta }) =>
            (puesta === null ? [] : respuestasDe(puesta)).every(({ hueco, valor, posicion }) => {
              const puesto = valores.get(hueco);
              const suyo = posicion !== null && puesto?.clase === 'lista' ? puesto.valores[posicion] : puesto;
              return suyo !== undefined && mismoValor(suyo, valor);
            }),
          );
        }),
    },
    {
      nombre: 'dos referencias juntas se quedan en `&&` solo si las dos lo son',
      seCumple: (estado) =>
        estado.actividad !== 'colapsar' ||
        casillasDe(estado).every((casilla) => {
          const { vale, parametro, queda } = casilla;
          if (!juntaDos(casilla)) return true;
          const esDoble = (tipo: typeof vale) => tipo.clase === 'referencia' && tipo.valor === 'rvalue';
          return esDoble(queda) === (esDoble(vale) && esDoble(parametro));
        }),
    },
  ],
};
