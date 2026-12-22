import { Bloque, Celdas, Lienzo, Rotulo } from '#ui/dibujo/primitivas.tsx';

export default function Dibujo() {
  return (
    <Lienzo
      ancho={960}
      alto={800}
      titulo="Las entradas del nivel 3 al nivel 0 en un procesador x86-64"
      descripcion="Arriba, el nivel 3, con un programa que pide, uno que tropieza y uno que intenta colarse, y a su derecha los aparatos. En medio, los cuatro registros que mira el procesador: el nivel, IA32_LSTAR, IA32_FMASK e IDTR. Abajo, el nivel 0: a la izquierda el arranque y la entrada de peticiones; en el centro la tabla de vectores, con sus 256 sitios y una puerta abierta, que tiene la dirección, quién puede llamar y qué pila se usa; a la derecha, las rutinas y la pila del núcleo."
    >
      <Bloque pieza="nivel-3" x={40} y={24} ancho={600} alto={132} rotulo="Nivel 3" detalle="los programas">
        <Bloque pieza="pide" x={16} y={60} ancho={176} alto={56} rotulo="Pide" detalle="syscall" />
        <Bloque pieza="tropieza" x={212} y={60} ancho={176} alto={56} rotulo="Tropieza" detalle="hlt" />
        <Bloque
          pieza="salta"
          x={408}
          y={60}
          ancho={176}
          alto={56}
          rotulo="Se cuela"
          detalle="jmp al núcleo"
        />
      </Bloque>
      <Bloque
        pieza="aparatos"
        x={680}
        y={24}
        ancho={240}
        alto={132}
        rotulo="Los aparatos"
        detalle="reloj, disco, red"
      />

      <Bloque
        pieza="registros"
        x={40}
        y={212}
        ancho={880}
        alto={128}
        rotulo="Lo que decide el procesador"
        detalle="solo se escribe en el nivel 0"
      >
        <Bloque pieza="cpl" x={16} y={56} ancho={197} alto={56} rotulo="El nivel" detalle="0 o 3" />
        <Bloque
          pieza="lstar"
          x={233}
          y={56}
          ancho={197}
          alto={56}
          rotulo="IA32_LSTAR"
          detalle="adónde va syscall"
        />
        <Bloque
          pieza="fmask"
          x={450}
          y={56}
          ancho={197}
          alto={56}
          rotulo="IA32_FMASK"
          detalle="qué se apaga"
        />
        <Bloque
          pieza="idtr"
          x={667}
          y={56}
          ancho={197}
          alto={56}
          rotulo="IDTR"
          detalle="dónde está la tabla"
        />
      </Bloque>

      <Bloque
        pieza="nivel-0"
        x={40}
        y={396}
        ancho={880}
        alto={380}
        rotulo="Nivel 0"
        detalle="el núcleo"
        trama="hundida"
      >
        <Bloque
          pieza="arranque"
          x={16}
          y={64}
          ancho={208}
          alto={72}
          rotulo="El arranque"
          detalle="pone las puertas"
        />
        <Bloque
          pieza="entrada"
          x={16}
          y={200}
          ancho={208}
          alto={96}
          rotulo="La entrada de peticiones"
          detalle="una para todas"
        />

        <Bloque
          pieza="idt"
          x={264}
          y={64}
          ancho={352}
          alto={300}
          rotulo="La tabla de vectores"
          detalle="256 puertas"
        >
          <Celdas x={16} y={64} filas={4} columnas={64} ancho={5} alto={9} />
          <Bloque pieza="puerta" x={16} y={128} ancho={320} alto={156} rotulo="Una puerta" detalle="16 bytes">
            <Bloque pieza="destino" x={12} y={56} ancho={296} alto={36} cuerpo={13} rotulo="La dirección" />
            <Bloque pieza="dpl" x={12} y={106} ancho={142} alto={36} cuerpo={13} rotulo="Quién llama" />
            <Bloque pieza="ist" x={166} y={106} ancho={142} alto={36} cuerpo={13} rotulo="Qué pila" />
          </Bloque>
        </Bloque>

        <Bloque
          pieza="rutinas"
          x={656}
          y={64}
          ancho={208}
          alto={120}
          rotulo="Las rutinas"
          detalle="una por motivo"
        />
        <Bloque pieza="pila" x={656} y={244} ancho={208} alto={120} rotulo="La pila del núcleo">
          <Rotulo x={14} y={64} texto="por dónde iba" cuerpo={13} />
          <Rotulo x={14} y={86} texto="y qué pila usaba" cuerpo={13} />
        </Bloque>
      </Bloque>
    </Lienzo>
  );
}
