import { Bloque, Lienzo, Rotulo } from '#ui/dibujo/primitivas.tsx';

export default function Dibujo() {
  return (
    <Lienzo
      ancho={960}
      alto={1010}
      titulo="El camino de una lectura en un Ryzen 9 8945HS, desde los registros de un núcleo hasta la memoria principal"
      descripcion="Arriba, uno de los ocho núcleos por dentro: los registros, las dos cachés L1 de 32 KiB, la lista de fallos en camino, los prebuscadores, las dos TLB, los seis recorredores de tablas y la L2 de 1 MiB. Debajo, la L3 de 16 MiB que comparten los ocho, con sus conjuntos y las etiquetas sombra. Más abajo, el controlador y la memoria principal, de donde salen líneas de 64 bytes."
    >
      <Bloque
        pieza="nucleo"
        x={40}
        y={24}
        ancho={880}
        alto={520}
        rotulo="Un núcleo"
        detalle="los otros siete son iguales"
      >
        <Bloque pieza="registros" x={24} y={64} ancho={400} alto={60} rotulo="Registros" />
        <Bloque
          pieza="l1-de-datos"
          x={24}
          y={164}
          ancho={190}
          alto={96}
          rotulo="L1 de datos"
          detalle="32 KiB · 4 ciclos"
        />
        <Bloque
          pieza="l1-de-instrucciones"
          x={234}
          y={164}
          ancho={190}
          alto={96}
          rotulo="L1 de instrucciones"
          detalle="32 KiB"
        />
        <Bloque
          pieza="l2"
          x={24}
          y={390}
          ancho={400}
          alto={106}
          rotulo="L2"
          detalle="1 MiB · 14 ciclos o más"
        />
        <Bloque
          pieza="tlb-l1"
          x={464}
          y={64}
          ancho={190}
          alto={76}
          rotulo="TLB de datos 1"
          detalle="72 entradas"
        />
        <Bloque
          pieza="tlb-l2"
          x={464}
          y={184}
          ancho={190}
          alto={76}
          rotulo="TLB de datos 2"
          detalle="3072 entradas"
        />
        <Bloque
          pieza="recorredor"
          x={464}
          y={304}
          ancho={190}
          alto={76}
          rotulo="Recorredor"
          detalle="uno de los 6"
        />
        <Bloque
          pieza="fallos-en-camino"
          x={674}
          y={64}
          ancho={182}
          alto={76}
          rotulo="Fallos en camino"
          detalle="hasta 24"
        />
        <Bloque
          pieza="prebuscadores-l1"
          x={674}
          y={184}
          ancho={182}
          alto={76}
          rotulo="Prebuscadores L1"
          detalle="tres"
        />
        <Bloque
          pieza="prebuscadores-l2"
          x={674}
          y={420}
          ancho={182}
          alto={76}
          rotulo="Prebuscadores L2"
          detalle="dos"
        />
      </Bloque>

      <Bloque
        pieza="l3"
        x={40}
        y={600}
        ancho={880}
        alto={150}
        rotulo="L3, de los ocho núcleos"
        detalle="16 MiB · 50 ciclos de media"
      >
        <Bloque
          pieza="conjunto-de-la-l3"
          x={24}
          y={70}
          ancho={400}
          alto={62}
          rotulo="Conjunto"
          detalle="de 16 vías"
        />
        <Bloque
          pieza="etiquetas-sombra"
          x={464}
          y={70}
          ancho={392}
          alto={62}
          rotulo="Etiquetas sombra"
          detalle="de las ocho L2"
        />
      </Bloque>

      <Bloque
        pieza="controlador"
        x={40}
        y={806}
        ancho={360}
        alto={80}
        rotulo="Controlador de memoria"
        detalle="en el procesador"
      />

      <Bloque pieza="memoria" x={504} y={806} ancho={416} alto={160} rotulo="Memoria principal">
        <Bloque pieza="linea" x={24} y={70} ancho={368} alto={66} rotulo="Línea" detalle="64 bytes" />
      </Bloque>

      <Rotulo x={40} y={990} texto="De arriba abajo, cada piso es más grande y contesta más tarde." />
    </Lienzo>
  );
}
