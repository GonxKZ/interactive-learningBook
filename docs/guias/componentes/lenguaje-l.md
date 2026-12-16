# El lenguaje L en los capítulos

Todo el motor de L vive en `#dominio/lenguaje-l/index.ts` sin dependencias externas. Cualquier capítulo puede analizar un programa, ejecutarlo en el intérprete de árbol o en la máquina virtual de pila, generar su LLVM IR o conectar un instrumento paso a paso mediante el contrato `Motor`.

## Analizar y ejecutar un programa en las tres etapas

```ts
import {
  PROGRAMA_HOLA,
  analizarPrograma,
  compilarABytecode,
  ejecutarInterprete,
  ejecutarVm,
  emitirLlvm,
} from '#dominio/lenguaje-l/index.ts';

const analisis = analizarPrograma(PROGRAMA_HOLA);
if (analisis.errores.length === 0) {
  const porArbol = ejecutarInterprete(analisis);
  const porPila = ejecutarVm(compilarABytecode(analisis));
  const { ir } = emitirLlvm(analisis);
  // `porArbol` y `porPila` tienen la misma `salida`, el mismo `error` y el mismo `presupuestoGastado`.
}
```

## Aplicar reglas de L a las partículas «P»

El anfitrión declara `Particula { id: Ent, x: Num, y: Num, vx: Num, vy: Num, edad: Ent }` y las constantes `RADIO` y `LADO`. Al entrar en una regla los campos reales se leen en binary64 y al salir se redondean al binary32 (`float`) de «P». Si una regla falla o cambia `id`, la partícula conserva el estado anterior a esa regla y el error queda anotado.

```ts
import {
  PROGRAMA_REGLAS,
  analizarPrograma,
  aplicarReglasInterprete,
  aplicarReglasVm,
  compilarABytecode,
} from '#dominio/lenguaje-l/index.ts';

const analisis = analizarPrograma(PROGRAMA_REGLAS);
const particulas = [{ id: 7n, x: 10, y: 1.5, vx: 2, vy: -3, edad: 0n }];
const paso1 = aplicarReglasInterprete(analisis, particulas, 0.1, { radio: 1, lado: 100 });
const paso1Vm = aplicarReglasVm(compilarABytecode(analisis), particulas, 0.1, { radio: 1, lado: 100 });
```

## Motores paso a paso para los instrumentos del volumen 3

Cada etapa expone un `Motor` determinista y con estado plano JSON-serializable, listo para avanzar, retroceder y examinar piezas con `historiaPropia`:

| Instrumento | Motor | Qué muestra en cada paso |
| --- | --- | --- |
| `ins-lexer-de-l` | `motorLexico` | Cursor UTF-8, ficha reconocida, regla ganadora y errores léxicos |
| `ins-descenso-recursivo-de-l` y `ins-pratt-de-l` | `motorSintactico` | Ficha actual, pila de reglas y pasos de Pratt (admite `tablaPratt` editable) |
| `ins-resolutor-de-nombres-de-l` | `motorResolutor` | Pila de ámbitos, ranuras asignadas y variables capturadas por clausuras |
| `ins-comprobador-de-tipos-de-l` | `motorTipos` | Regla aplicada, premisas y tipo deducido en cada nodo |
| `ins-interprete-de-l` | `motorInterprete` | Entorno activo, celdas, presupuesto consumido y salida acumulada |
| `ins-maquina-virtual-de-l` | `motorMaquinaVirtual` | Desensamblado, instrucción, pila de operandos, marcos y capturas abiertas/cerradas |
| `ins-emisor-llvm-de-l` | `motorEmisorLlvm` | Módulo LLVM IR y correspondencia de cada instrucción con la tabla de bajada |

Ejemplo de uso de `motorSintactico` cambiando la precedencia de `no` en `ins-pratt-de-l`:

```ts
import { TABLA_PRATT_DE_L, motorSintactico } from '#dominio/lenguaje-l/index.ts';
import { historiaPropia } from '#dominio/laboratorios/nucleo/historias.ts';

const historia = historiaPropia(motorSintactico, {
  id: 'no-estilo-c',
  titulo: 'Subir la precedencia de no',
  invitacion: 'Compara el árbol de `no a == b` en L y en C.',
  configuracion: {
    fuente: 'sea r = no a == b;',
    tablaPratt: { ...TABLA_PRATT_DE_L, prefijoNo: 80 },
  },
  horizonte: 100,
  fotogramas: [0],
});
```

## Comprobar la bajada contra LLVM real en esta máquina

El runtime mínimo en C (`ejemplos/lenguaje-l/l_rt.c`) y el verificador (`ejemplos/lenguaje-l/verificar-llvm.ts`) compilan el IR con `opt`, `llc`, `clang` y `lli` y guardan los resultados en `ejemplos/lenguaje-l/evidencia-llvm.json`:

```bash
node ejemplos/lenguaje-l/verificar-llvm.ts
```
