import { Bloque, Lienzo, Rotulo } from '#ui/dibujo/primitivas.tsx';

/** Donde empieza lo que tiene todos los permisos, a la misma altura en los tres diseños. */
const FRONTERA = 360;
/** El disco, también a la misma altura: es igual en los tres, y lo que cambia es quién le da órdenes. */
const DISCO = { x: 16, y: 628, ancho: 248, alto: 60 } as const;
const ALTO = 704;

/**
 * Los cuatro mensajes de una lectura y el aviso, en el orden en que se mandan. Van entre los programas y
 * el núcleo para que se vean a la vez el que manda, el que recibe y el que los entrega.
 */
const MENSAJES = [
  { pieza: 'mensaje-1', x: 16, ancho: 36, texto: '1' },
  { pieza: 'mensaje-2', x: 62, ancho: 36, texto: '2' },
  { pieza: 'aviso', x: 108, ancho: 64, texto: 'aviso' },
  { pieza: 'mensaje-3', x: 182, ancho: 36, texto: '3' },
  { pieza: 'mensaje-4', x: 228, ancho: 36, texto: '4' },
] as const;

export default function Dibujo() {
  return (
    <Lienzo
      ancho={960}
      alto={752}
      titulo="Qué servicios tienen todos los permisos en un núcleo monolítico, en un micronúcleo y en un exonúcleo"
      descripcion="Tres diseños, uno al lado del otro. En cada uno, arriba está lo que no tiene permisos y abajo, a la misma altura en los tres, el núcleo. En el monolítico solo está fuera tu programa, y dentro están los archivos, la memoria, la red y el controlador del disco. En el micronúcleo están fuera tu programa, los archivos, el controlador y el paginador, y dentro quedan los mensajes, los turnos y la separación. Entre los programas y el núcleo van, numerados, los cuatro mensajes de una lectura, y en medio el aviso del disco. En el exonúcleo, los archivos y la memoria van en una biblioteca dentro de tu programa, y el núcleo sabe de quién es cada cosa, lo comprueba y lo retira. Debajo de cada núcleo está el disco."
    >
      <Bloque
        pieza="monolitico"
        x={40}
        y={24}
        ancho={280}
        alto={ALTO}
        rotulo="Monolítico"
        detalle="Linux, xv6"
      >
        <Bloque
          pieza="mono-programa"
          x={16}
          y={64}
          ancho={248}
          alto={60}
          rotulo="Tu programa"
          detalle="sin permisos"
        />
        <Bloque
          pieza="mono-nucleo"
          x={16}
          y={FRONTERA}
          ancho={248}
          alto={252}
          rotulo="El núcleo"
          detalle="con todos los permisos"
          trama="hundida"
        >
          <Bloque pieza="mono-archivos" x={12} y={64} ancho={106} alto={76} rotulo="Archivos" />
          <Bloque pieza="mono-memoria" x={130} y={64} ancho={106} alto={76} rotulo="Memoria" />
          <Bloque pieza="mono-disco" x={12} y={164} ancho={106} alto={76} rotulo="Controlador" />
          <Bloque pieza="mono-red" x={130} y={164} ancho={106} alto={76} rotulo="Red" />
        </Bloque>
        <Bloque pieza="mono-aparato" {...DISCO} rotulo="El disco" detalle="lo maneja el núcleo" />
      </Bloque>

      <Bloque pieza="micronucleo" x={340} y={24} ancho={280} alto={ALTO} rotulo="Micronúcleo" detalle="L4">
        <Bloque
          pieza="micro-programa"
          x={16}
          y={64}
          ancho={248}
          alto={60}
          rotulo="Tu programa"
          detalle="sin permisos"
        />
        <Bloque pieza="micro-archivos" x={16} y={146} ancho={106} alto={60} rotulo="Archivos" />
        <Bloque pieza="micro-disco" x={142} y={146} ancho={122} alto={60} rotulo="Controlador" />
        <Bloque pieza="micro-paginador" x={16} y={228} ancho={122} alto={60} rotulo="Paginador" />
        <Rotulo x={16} y={304} texto="los mensajes de una lectura" cuerpo={13} />
        {MENSAJES.map(({ pieza, x, ancho, texto }) => (
          <Bloque key={pieza} pieza={pieza} x={x} y={312} ancho={ancho} alto={32}>
            <Rotulo x={ancho / 2} y={21} texto={texto} ancla="medio" cuerpo={13} />
          </Bloque>
        ))}
        <Bloque
          pieza="micro-nucleo"
          x={16}
          y={FRONTERA}
          ancho={248}
          alto={168}
          rotulo="El núcleo"
          detalle="con todos los permisos"
          trama="hundida"
        >
          <Bloque pieza="micro-mensajes" x={12} y={64} ancho={224} alto={36} rotulo="Mensajes" />
          <Bloque pieza="micro-hilos" x={12} y={116} ancho={106} alto={36} rotulo="Turnos" />
          <Bloque pieza="micro-espacios" x={130} y={116} ancho={106} alto={36} rotulo="Separación" />
        </Bloque>
        <Bloque pieza="micro-aparato" {...DISCO} rotulo="El disco" detalle="lo maneja un programa" />
      </Bloque>

      <Bloque
        pieza="exonucleo"
        x={640}
        y={24}
        ancho={280}
        alto={ALTO}
        rotulo="Exonúcleo"
        detalle="Aegis, 1995"
      >
        <Bloque
          pieza="exo-programa"
          x={16}
          y={64}
          ancho={248}
          alto={224}
          rotulo="Tu programa"
          detalle="sin permisos"
        >
          <Bloque pieza="exo-biblioteca" x={12} y={64} ancho={224} alto={148} rotulo="Su biblioteca">
            <Bloque pieza="exo-archivos" x={12} y={44} ancho={200} alto={36} cuerpo={13} rotulo="Archivos" />
            <Bloque pieza="exo-memoria" x={12} y={96} ancho={200} alto={36} cuerpo={13} rotulo="Memoria" />
          </Bloque>
        </Bloque>
        <Bloque
          pieza="exo-nucleo"
          x={16}
          y={FRONTERA}
          ancho={248}
          alto={168}
          rotulo="El núcleo"
          detalle="con todos los permisos"
          trama="hundida"
        >
          <Bloque pieza="exo-comprobar" x={12} y={64} ancho={106} alto={36} rotulo="Comprobar" />
          <Bloque pieza="exo-retirar" x={130} y={64} ancho={106} alto={36} rotulo="Retirar" />
          <Bloque pieza="exo-duenos" x={12} y={116} ancho={224} alto={36} rotulo="De quién es" />
        </Bloque>
        <Bloque pieza="exo-aparato" {...DISCO} rotulo="El disco" detalle="repartido por bloques" />
      </Bloque>
    </Lienzo>
  );
}
