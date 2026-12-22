/*
 * Evalúa en C las expresiones que modela src/domain/laboratorios/lab01/enteros/lenguaje.ts, compilado
 * con -fsanitize=undefined y -fsanitize-trap=undefined: si una expresión tiene comportamiento indefinido,
 * UBSan detiene el programa con SIGILL, y aquí se recoge para seguir con el caso siguiente.
 *
 * Lee un caso por línea de la entrada estándar:
 *     <operador> <tipo de a> <tipo de b> <patrón de a> <patrón de b>
 * Los tipos son índices: 0 signed char, 1 unsigned char, 2 short, 3 unsigned short, 4 int,
 * 5 unsigned int, 6 long, 7 unsigned long. Los patrones van en hexadecimal y se copian tal cual en la
 * variable, así que un patrón con el bit alto encendido es un negativo en un tipo con signo.
 * Operadores: + - * / % << >> & | ^ < , y además «neg» (-a), «not» (~a) y «cast» ((tipo de b) a).
 *
 * Escribe una línea por caso: «UB», o bien
 *     <tipo de la expresión> <valor> <valor guardado en una variable del tipo de a>
 * con los valores en decimal. En «cast» no hay tercer valor.
 */
#define _GNU_SOURCE
#include <setjmp.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static sigjmp_buf salto;

static void al_detenerse(int senal) {
  (void)senal;
  siglongjmp(salto, 1);
}

enum { SUMA, RESTA, PRODUCTO, COCIENTE, RESTO, IZQUIERDA, DERECHA, Y, O, OEX, MENOR, NEG, NOT, CAST };

static int operador_de(const char *texto) {
  static const char *const nombres[] = {"+", "-", "*", "/", "%", "<<", ">>", "&", "|", "^", "<", "neg", "not", "cast"};
  for (int i = 0; i < (int)(sizeof nombres / sizeof nombres[0]); i++)
    if (!strcmp(texto, nombres[i])) return i;
  fprintf(stderr, "operador desconocido: %s\n", texto);
  exit(2);
}

#define NOMBRE_DE_TIPO(e)                                                                            \
  _Generic((e),                                                                                      \
      signed char: "signed-char",                                                                    \
      unsigned char: "unsigned-char",                                                                \
      short: "short",                                                                                \
      unsigned short: "unsigned-short",                                                              \
      int: "int",                                                                                    \
      unsigned int: "unsigned-int",                                                                  \
      long: "long",                                                                                  \
      unsigned long: "unsigned-long")

static void imprimir(__int128 valor) {
  char cifras[48];
  int n = 0;
  int negativo = valor < 0;
  unsigned __int128 resto = negativo ? -(unsigned __int128)valor : (unsigned __int128)valor;
  do {
    cifras[n++] = (char)('0' + (int)(resto % 10));
    resto /= 10;
  } while (resto);
  if (negativo) putchar('-');
  while (n) putchar(cifras[--n]);
}

/* El tipo y el valor de la expresión y, si se pide, lo que queda al guardarla en una variable de tipo TA. */
#define SALIDA(TA, e, guardar)                                                                       \
  do {                                                                                               \
    __int128 valor = (__int128)(e);                                                                  \
    fputs(NOMBRE_DE_TIPO(e), stdout);                                                                \
    putchar(' ');                                                                                    \
    imprimir(valor);                                                                                 \
    if (guardar) {                                                                                   \
      TA guardado = (TA)(e);                                                                         \
      putchar(' ');                                                                                  \
      imprimir((__int128)guardado);                                                                  \
    }                                                                                                \
    putchar('\n');                                                                                   \
  } while (0)

#define PARA_CADA_B(M, ia, TA)                                                                       \
  M(ia, TA, 0, signed char)                                                                          \
  M(ia, TA, 1, unsigned char)                                                                        \
  M(ia, TA, 2, short)                                                                                \
  M(ia, TA, 3, unsigned short)                                                                       \
  M(ia, TA, 4, int)                                                                                  \
  M(ia, TA, 5, unsigned int)                                                                         \
  M(ia, TA, 6, long)                                                                                 \
  M(ia, TA, 7, unsigned long)

#define PARA_CADA_PAR(M)                                                                             \
  PARA_CADA_B(M, 0, signed char)                                                                     \
  PARA_CADA_B(M, 1, unsigned char)                                                                   \
  PARA_CADA_B(M, 2, short)                                                                           \
  PARA_CADA_B(M, 3, unsigned short)                                                                  \
  PARA_CADA_B(M, 4, int)                                                                             \
  PARA_CADA_B(M, 5, unsigned int)                                                                    \
  PARA_CADA_B(M, 6, long)                                                                            \
  PARA_CADA_B(M, 7, unsigned long)

/* volatile: que el compilador no pueda calcular nada antes de tiempo. */
#define EVALUAR(ia, TA, ib, TB)                                                                      \
  static void evaluar_##ia##_##ib(int op, uint64_t pa, uint64_t pb) {                                \
    TA ca;                                                                                           \
    TB cb;                                                                                           \
    memcpy(&ca, &pa, sizeof ca);                                                                     \
    memcpy(&cb, &pb, sizeof cb);                                                                     \
    volatile TA a = ca;                                                                              \
    volatile TB b = cb;                                                                              \
    switch (op) {                                                                                    \
      case SUMA: SALIDA(TA, a + b, 1); break;                                                        \
      case RESTA: SALIDA(TA, a - b, 1); break;                                                       \
      case PRODUCTO: SALIDA(TA, a * b, 1); break;                                                    \
      case COCIENTE: SALIDA(TA, a / b, 1); break;                                                    \
      case RESTO: SALIDA(TA, a % b, 1); break;                                                       \
      case IZQUIERDA: SALIDA(TA, a << b, 1); break;                                                  \
      case DERECHA: SALIDA(TA, a >> b, 1); break;                                                    \
      case Y: SALIDA(TA, a & b, 1); break;                                                           \
      case O: SALIDA(TA, a | b, 1); break;                                                           \
      case OEX: SALIDA(TA, a ^ b, 1); break;                                                         \
      case MENOR: SALIDA(TA, a < b, 1); break;                                                       \
      case NEG: SALIDA(TA, -a, 1); break;                                                            \
      case NOT: SALIDA(TA, ~a, 1); break;                                                            \
      case CAST: SALIDA(TA, (TB)a, 0); break;                                                        \
      default: exit(2);                                                                              \
    }                                                                                                \
  }

PARA_CADA_PAR(EVALUAR)

#define ENTRADA(ia, TA, ib, TB) [ia * 8 + ib] = evaluar_##ia##_##ib,
static void (*const evaluadores[64])(int, uint64_t, uint64_t) = {PARA_CADA_PAR(ENTRADA)};

int main(void) {
  struct sigaction accion;
  memset(&accion, 0, sizeof accion);
  accion.sa_handler = al_detenerse;
  sigemptyset(&accion.sa_mask);
  sigaction(SIGILL, &accion, NULL);

  static char linea[256];
  static char salida[1 << 16];
  setvbuf(stdout, salida, _IOFBF, sizeof salida);
  while (fgets(linea, sizeof linea, stdin)) {
    char operador[8];
    int ta, tb;
    unsigned long long pa, pb;
    if (sscanf(linea, "%7s %d %d %llx %llx", operador, &ta, &tb, &pa, &pb) != 5 || ta < 0 || ta > 7 ||
        tb < 0 || tb > 7) {
      fprintf(stderr, "línea mal formada: %s", linea);
      return 2;
    }
    int op = operador_de(operador);
    if (sigsetjmp(salto, 1)) {
      puts("UB");
      continue;
    }
    evaluadores[ta * 8 + tb](op, pa, pb);
  }
  return 0;
}
