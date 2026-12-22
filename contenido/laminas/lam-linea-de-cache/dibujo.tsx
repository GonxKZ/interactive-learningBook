import { Bloque, Bus, Celdas, Lienzo, Rotulo } from '#ui/dibujo/primitivas.tsx';

export default function Dibujo() {
  return (
    <Lienzo
      ancho={960}
      alto={704}
      titulo="La caché L1 de datos de un núcleo Zen 4, con la dirección que la consulta y la caché L2 que la alimenta"
      descripcion="Arriba, la dirección lineal partida en tres trozos: los bits 12 y siguientes, el índice (bits 11 a 6) y el desplazamiento (bits 5 a 0). En medio, la L1 de datos enseña uno de sus 64 conjuntos; dentro, una de sus 8 vías abierta, con su microetiqueta y sus 64 bytes de datos, y debajo las otras 7. Abajo, la L2 envía líneas a la L1 por un camino de 32 bytes."
    >
      <Bloque pieza="direccion" x={40} y={24} ancho={880} alto={130} rotulo="Dirección lineal">
        <Bloque
          x={16}
          y={56}
          ancho={456}
          alto={58}
          rotulo="Bits 12 y siguientes"
          cuerpo={15}
          trama="hundida"
        />
        <Bloque pieza="indice" x={480} y={56} ancho={180} alto={58} rotulo="Índice" detalle="bits 11 a 6" />
        <Bloque
          pieza="desplazamiento"
          x={668}
          y={56}
          ancho={196}
          alto={58}
          rotulo="Desplazamiento"
          detalle="bits 5 a 0"
        />
      </Bloque>

      <Bloque
        pieza="l1d"
        x={40}
        y={200}
        ancho={880}
        alto={380}
        rotulo="Caché L1 de datos"
        detalle="32 KiB · 8 vías · 64 conjuntos"
      >
        <Bloque
          pieza="conjunto"
          x={20}
          y={84}
          ancho={840}
          alto={276}
          rotulo="Conjunto"
          detalle="uno de los 64"
        >
          <Bloque pieza="via" x={16} y={64} ancho={808} alto={120} rotulo="Vía" detalle="una de las 8">
            <Bloque
              pieza="microetiqueta"
              x={12}
              y={44}
              ancho={150}
              alto={64}
              rotulo="Microetiqueta"
              trama="diagonal"
            />
            <Bloque pieza="datos" x={172} y={40} ancho={624} alto={68} rotulo="Datos · 64 bytes">
              <Celdas x={8} y={30} filas={1} columnas={64} ancho={9.5} alto={28} />
            </Bloque>
          </Bloque>
          <Celdas x={16} y={196} filas={7} columnas={1} ancho={560} alto={9} trama={() => 'hundida'} />
          <Rotulo x={592} y={236} texto="Las otras 7 vías, iguales" />
        </Bloque>
      </Bloque>

      <Bus
        puntos={[
          { x: 480, y: 620 },
          { x: 480, y: 580 },
        ]}
        anchura="32 bytes"
      />

      <Bloque pieza="l2" x={40} y={620} ancho={880} alto={64} rotulo="Caché L2" detalle="1 MiB · 8 vías" />
    </Lienzo>
  );
}
