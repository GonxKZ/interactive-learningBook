import { Bloque, Celdas, Lienzo } from '#ui/dibujo/primitivas.tsx';

/** Los cinco primeros los usa el procesador al saltar. El último es para que el núcleo deje algo un momento. */
const REGISTROS = [
  { pieza: 'pc', rotulo: 'pc', detalle: 'por dónde va' },
  { pieza: 'sstatus', rotulo: 'sstatus', detalle: 'de qué nivel' },
  { pieza: 'sepc', rotulo: 'sepc', detalle: 'dónde volver' },
  { pieza: 'scause', rotulo: 'scause', detalle: 'el motivo' },
  { pieza: 'stvec', rotulo: 'stvec', detalle: 'la puerta' },
  { pieza: 'sscratch', rotulo: 'sscratch', detalle: 'de reserva' },
] as const;

const DESTINOS = [
  { pieza: 'syscall', rotulo: 'syscall', detalle: 'si es una petición' },
  { pieza: 'vmfault', rotulo: 'vmfault', detalle: 'si falta una página' },
  { pieza: 'devintr', rotulo: 'devintr', detalle: 'si ha sido un aparato' },
  { pieza: 'cierre', rotulo: 'Cerrar el programa', detalle: 'si no tiene arreglo' },
] as const;

export default function Dibujo() {
  return (
    <Lienzo
      ancho={960}
      alto={724}
      titulo="Cómo se entra en xv6 desde un programa y cómo se vuelve"
      descripcion="Arriba, el programa, con una petición, un fallo y una suma cualquiera, y a su derecha el reloj y el disco. En medio, los seis registros en los que el procesador apunta lo que ha pasado. Abajo, el núcleo: a la izquierda el trampolín, con la rutina que guarda los registros y la que los repone; después el trapframe, donde se guardan junto a la dirección de vuelta, y la función que lee el motivo; a la derecha, las cuatro cosas que puede hacer y la función que prepara la vuelta."
    >
      <Bloque
        pieza="programa"
        x={40}
        y={24}
        ancho={560}
        alto={132}
        rotulo="Tu programa"
        detalle="modo usuario"
      >
        <Bloque pieza="peticion" x={16} y={60} ancho={166} alto={56} rotulo="Una petición" detalle="ecall" />
        <Bloque pieza="fallo" x={196} y={60} ancho={166} alto={56} rotulo="Un fallo" detalle="una lectura" />
        <Bloque
          pieza="cualquiera"
          x={376}
          y={60}
          ancho={168}
          alto={56}
          rotulo="Una suma"
          detalle="sin nada malo"
        />
      </Bloque>
      <Bloque pieza="aparatos" x={640} y={24} ancho={280} alto={132} rotulo="Los aparatos">
        <Bloque pieza="reloj" x={16} y={60} ancho={116} alto={56} rotulo="El reloj" />
        <Bloque pieza="disco" x={148} y={60} ancho={116} alto={56} rotulo="El disco" />
      </Bloque>

      <Bloque
        pieza="procesador"
        x={40}
        y={212}
        ancho={880}
        alto={132}
        rotulo="Los registros del salto"
        detalle="menos pc, solo del núcleo"
      >
        {REGISTROS.map(({ pieza, rotulo, detalle }, lugar) => (
          <Bloque
            key={pieza}
            pieza={pieza}
            x={16 + lugar * 143}
            y={60}
            ancho={132}
            alto={56}
            rotulo={rotulo}
            detalle={detalle}
          />
        ))}
      </Bloque>

      <Bloque
        pieza="nucleo"
        x={40}
        y={400}
        ancho={880}
        alto={300}
        rotulo="El núcleo de xv6"
        detalle="modo supervisor"
      >
        <Bloque pieza="trampolin" x={16} y={60} ancho={216} alto={224} rotulo="El trampolín">
          <Bloque
            pieza="uservec"
            x={16}
            y={48}
            ancho={184}
            alto={64}
            rotulo="uservec"
            detalle="guarda y entra"
          />
          <Bloque
            pieza="userret"
            x={16}
            y={144}
            ancho={184}
            alto={64}
            rotulo="userret"
            detalle="repone y vuelve"
          />
        </Bloque>
        <Bloque
          pieza="usertrap"
          x={272}
          y={60}
          ancho={184}
          alto={64}
          rotulo="usertrap"
          detalle="lee el motivo"
        />
        <Bloque pieza="trapframe" x={272} y={188} ancho={184} alto={96} rotulo="El trapframe">
          {/* Los 31 registros y, aparte, la dirección de vuelta. */}
          <Celdas x={12} y={48} filas={1} columnas={16} ancho={6.5} alto={16} />
          <Celdas x={12} y={64} filas={1} columnas={15} ancho={6.5} alto={16} />
          <Celdas
            x={122}
            y={48}
            filas={1}
            columnas={1}
            ancho={52}
            alto={32}
            cuerpo={13}
            texto={() => 'vuelta'}
          />
        </Bloque>
        {DESTINOS.map(({ pieza, rotulo, detalle }, lugar) => (
          <Bloque
            key={pieza}
            pieza={pieza}
            x={496}
            y={60 + lugar * 57}
            ancho={184}
            alto={52}
            rotulo={rotulo}
            detalle={detalle}
          />
        ))}
        <Bloque
          pieza="preparar-vuelta"
          x={720}
          y={116}
          ancho={144}
          alto={64}
          rotulo="prepare_return"
          detalle="deja la puerta lista"
        />
      </Bloque>
    </Lienzo>
  );
}
