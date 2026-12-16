/*
 * Ejecuta en la CPU las instrucciones que modela src/domain/laboratorios/lab01/enteros/maquina.ts.
 *
 * Lee un caso por línea de la entrada estándar:
 *     <instrucción> <anchura> <hasta> <a> <b> <banderas>
 * y escribe una línea por caso:
 *     <resultado> <alto> <rflags> <excepción>
 * Los números van en hexadecimal; «-» donde no hay valor. <banderas> lleva CF, OF, SF y ZF en sus
 * bits 0 a 3, y son las que había antes de la instrucción. <rflags> es el registro entero después.
 *
 * Solo para x86-64 con Linux. Compílalo con -mno-red-zone: el ensamblador en línea apila RFLAGS por
 * debajo del puntero de pila.
 */
#define _GNU_SOURCE
#include <setjmp.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ucontext.h>

typedef unsigned __int128 u128;

static sigjmp_buf salto;
static volatile uint64_t rflags_en_la_excepcion;

static void al_dividir_mal(int senal, siginfo_t *info, void *contexto) {
  (void)senal;
  (void)info;
  ucontext_t *uc = contexto;
  rflags_en_la_excepcion = (uint64_t)uc->uc_mcontext.gregs[REG_EFL];
  siglongjmp(salto, 1);
}

/* IF y el bit 1, que siempre vale 1. Ni TF ni DF. */
static uint64_t rflags_de(unsigned banderas) {
  return 0x202u | ((banderas & 1u) << 0) | ((banderas >> 1 & 1u) << 11) | ((banderas >> 2 & 1u) << 7) |
         ((banderas >> 3 & 1u) << 6);
}

#define FLAGS_ENTRA "pushq %[fl]\n\tpopfq\n\t"
#define FLAGS_SALE "\n\tpushfq\n\tpopq %[out]"

/* Dos operandos: v = v op b. */
#define BINARIA(nombre, op, T, c)                                                                    \
  static uint64_t nombre(T a, T b, uint64_t fl, uint64_t *r) {                                       \
    uint64_t out;                                                                                    \
    T v = a;                                                                                         \
    __asm__ volatile(FLAGS_ENTRA op " %[b], %[v]" FLAGS_SALE                                         \
                     : [v] "+" c(v), [out] "=&r"(out)                                                \
                     : [b] c(b), [fl] "r"(fl)                                                        \
                     : "cc");                                                                        \
    *r = (uint64_t)v;                                                                                \
    return out;                                                                                      \
  }

/* Un operando: v = op v. */
#define UNARIA(nombre, op, T, c)                                                                     \
  static uint64_t nombre(T a, uint64_t fl, uint64_t *r) {                                            \
    uint64_t out;                                                                                    \
    T v = a;                                                                                         \
    __asm__ volatile(FLAGS_ENTRA op " %[v]" FLAGS_SALE : [v] "+" c(v), [out] "=&r"(out) : [fl] "r"(fl) \
                     : "cc");                                                                        \
    *r = (uint64_t)v;                                                                                \
    return out;                                                                                      \
  }

/* Desplazar y rotar: la cuenta va en CL. */
#define CUENTA(nombre, op, T, c)                                                                     \
  static uint64_t nombre(T a, uint8_t cuenta, uint64_t fl, uint64_t *r) {                            \
    uint64_t out;                                                                                    \
    T v = a;                                                                                         \
    __asm__ volatile(FLAGS_ENTRA op " %%cl, %[v]" FLAGS_SALE                                         \
                     : [v] "+" c(v), [out] "=&r"(out)                                                \
                     : "c"(cuenta), [fl] "r"(fl)                                                     \
                     : "cc");                                                                        \
    *r = (uint64_t)v;                                                                                \
    return out;                                                                                      \
  }

#define CUATRO(macro, base)                                                                          \
  macro(base##8, #base "b", uint8_t, "q") macro(base##16, #base "w", uint16_t, "r")                 \
      macro(base##32, #base "l", uint32_t, "r") macro(base##64, #base "q", uint64_t, "r")

CUATRO(BINARIA, add)
CUATRO(BINARIA, sub)
CUATRO(BINARIA, cmp)
CUATRO(BINARIA, and)
CUATRO(BINARIA, or)
CUATRO(BINARIA, xor)
CUATRO(UNARIA, neg)
CUATRO(UNARIA, not)
CUATRO(CUENTA, shl)
CUATRO(CUENTA, shr)
CUATRO(CUENTA, sar)
CUATRO(CUENTA, rol)
CUATRO(CUENTA, ror)

/* MUL e IMUL de un operando: el producto de 2n bits queda en AH:AL, DX:AX, EDX:EAX o RDX:RAX. */
#define PRODUCTO(nombre, op)                                                                         \
  static uint64_t nombre##8(uint64_t a, uint64_t b, uint64_t fl, uint64_t *bajo, uint64_t *alto) {   \
    uint64_t out;                                                                                    \
    uint16_t ax = (uint8_t)a;                                                                        \
    uint8_t m = (uint8_t)b;                                                                          \
    __asm__ volatile(FLAGS_ENTRA op "b %[m]" FLAGS_SALE : "+a"(ax), [out] "=&r"(out)                 \
                     : [m] "q"(m), [fl] "r"(fl)                                                      \
                     : "cc");                                                                        \
    *bajo = ax & 0xffu;                                                                              \
    *alto = ax >> 8;                                                                                 \
    return out;                                                                                      \
  }                                                                                                  \
  PRODUCTO_ANCHO(nombre##16, op "w", uint16_t)                                                       \
  PRODUCTO_ANCHO(nombre##32, op "l", uint32_t)                                                       \
  PRODUCTO_ANCHO(nombre##64, op "q", uint64_t)

#define PRODUCTO_ANCHO(nombre, op, T)                                                                \
  static uint64_t nombre(uint64_t a, uint64_t b, uint64_t fl, uint64_t *bajo, uint64_t *alto) {      \
    uint64_t out;                                                                                    \
    T x = (T)a, d, m = (T)b;                                                                         \
    __asm__ volatile(FLAGS_ENTRA op " %[m]" FLAGS_SALE : "+a"(x), "=d"(d), [out] "=&r"(out)          \
                     : [m] "r"(m), [fl] "r"(fl)                                                      \
                     : "cc");                                                                        \
    *bajo = x;                                                                                       \
    *alto = d;                                                                                       \
    return out;                                                                                      \
  }

PRODUCTO(mul, "mul")
PRODUCTO(imul, "imul")

/*
 * DIV e IDIV: el dividendo es A extendido al doble de bits (con ceros o con su signo), como lo dejan
 * CBW, CWD, CDQ o CQO. Cociente en AL, AX, EAX o RAX; resto en AH, DX, EDX o RDX.
 */
#define COCIENTE(nombre, op, extender)                                                               \
  static uint64_t nombre##8(uint64_t a, uint64_t b, uint64_t fl, uint64_t *q, uint64_t *rr) {        \
    uint64_t out;                                                                                    \
    uint16_t ax = extender ? (uint16_t)(int16_t)(int8_t)a : (uint16_t)(uint8_t)a;                    \
    uint8_t m = (uint8_t)b;                                                                          \
    __asm__ volatile(FLAGS_ENTRA op "b %[m]" FLAGS_SALE : "+a"(ax), [out] "=&r"(out)                 \
                     : [m] "q"(m), [fl] "r"(fl)                                                      \
                     : "cc");                                                                        \
    *q = ax & 0xffu;                                                                                 \
    *rr = ax >> 8;                                                                                   \
    return out;                                                                                      \
  }                                                                                                  \
  COCIENTE_ANCHO(nombre##16, op "w", uint16_t, int16_t, extender)                                    \
  COCIENTE_ANCHO(nombre##32, op "l", uint32_t, int32_t, extender)                                    \
  COCIENTE_ANCHO(nombre##64, op "q", uint64_t, int64_t, extender)

#define COCIENTE_ANCHO(nombre, op, T, S, extender)                                                   \
  static uint64_t nombre(uint64_t a, uint64_t b, uint64_t fl, uint64_t *q, uint64_t *rr) {           \
    uint64_t out;                                                                                    \
    T x = (T)a, m = (T)b;                                                                            \
    T d = extender && (S)x < 0 ? (T)~(T)0 : 0;                                                       \
    __asm__ volatile(FLAGS_ENTRA op " %[m]" FLAGS_SALE : "+a"(x), "+d"(d), [out] "=&r"(out)          \
                     : [m] "r"(m), [fl] "r"(fl)                                                      \
                     : "cc");                                                                        \
    *q = x;                                                                                          \
    *rr = d;                                                                                         \
    return out;                                                                                      \
  }

COCIENTE(div, "div", 0)
COCIENTE(idiv, "idiv", 1)

/* MOVSX y MOVZX. El destino empieza lleno de unos para ver que la instrucción escribe todos sus bits. */
#define EXTENSION(nombre, op, F, T, c, prefijo)                                                      \
  static uint64_t nombre(uint64_t a, uint64_t fl, uint64_t *r) {                                     \
    uint64_t out;                                                                                    \
    F x = (F)a;                                                                                      \
    T v = (T)~(T)0;                                                                                  \
    __asm__ volatile(FLAGS_ENTRA op " %" prefijo "[x], %[v]" FLAGS_SALE                              \
                     : [v] "+r"(v), [out] "=&r"(out)                                                 \
                     : [x] c(x), [fl] "r"(fl)                                                        \
                     : "cc");                                                                        \
    *r = (uint64_t)v;                                                                                \
    return out;                                                                                      \
  }

EXTENSION(movsx8_16, "movsbw", uint8_t, uint16_t, "q", "")
EXTENSION(movsx8_32, "movsbl", uint8_t, uint32_t, "q", "")
EXTENSION(movsx8_64, "movsbq", uint8_t, uint64_t, "q", "")
EXTENSION(movsx16_32, "movswl", uint16_t, uint32_t, "r", "")
EXTENSION(movsx16_64, "movswq", uint16_t, uint64_t, "r", "")
EXTENSION(movsx32_64, "movslq", uint32_t, uint64_t, "r", "")
EXTENSION(movzx8_16, "movzbw", uint8_t, uint16_t, "q", "")
EXTENSION(movzx8_32, "movzbl", uint8_t, uint32_t, "q", "")
EXTENSION(movzx8_64, "movzbq", uint8_t, uint64_t, "q", "")
EXTENSION(movzx16_32, "movzwl", uint16_t, uint32_t, "r", "")
EXTENSION(movzx16_64, "movzwq", uint16_t, uint64_t, "r", "")

/* De 32 a 64 bits no hay MOVZX: un MOV de 32 bits ya pone a cero la mitad alta del registro. */
static uint64_t movzx32_64(uint64_t a, uint64_t fl, uint64_t *r) {
  uint64_t out;
  uint32_t x = (uint32_t)a;
  uint64_t v = ~(uint64_t)0;
  __asm__ volatile(FLAGS_ENTRA "movl %k[x], %k[v]" FLAGS_SALE : [v] "+r"(v), [out] "=&r"(out)
                   : [x] "r"(x), [fl] "r"(fl)
                   : "cc");
  *r = v;
  return out;
}

#define SEGUN_ANCHURA(f, anchura, ...)                                                               \
  ((anchura) == 8 ? f##8(__VA_ARGS__) : (anchura) == 16 ? f##16(__VA_ARGS__)                         \
   : (anchura) == 32                  ? f##32(__VA_ARGS__)                                            \
                                      : f##64(__VA_ARGS__))

static int ejecutar(const char *instr, int anchura, int hasta, uint64_t a, uint64_t b, uint64_t fl,
                    uint64_t *resultado, uint64_t *alto, uint64_t *rflags) {
  /* Devuelve qué hay: 0 nada (CMP), 1 solo resultado, 2 resultado y alto. */
  if (!strcmp(instr, "add")) return *rflags = SEGUN_ANCHURA(add, anchura, a, b, fl, resultado), 1;
  if (!strcmp(instr, "sub")) return *rflags = SEGUN_ANCHURA(sub, anchura, a, b, fl, resultado), 1;
  if (!strcmp(instr, "cmp")) return *rflags = SEGUN_ANCHURA(cmp, anchura, a, b, fl, resultado), 0;
  if (!strcmp(instr, "and")) return *rflags = SEGUN_ANCHURA(and, anchura, a, b, fl, resultado), 1;
  if (!strcmp(instr, "or")) return *rflags = SEGUN_ANCHURA(or, anchura, a, b, fl, resultado), 1;
  if (!strcmp(instr, "xor")) return *rflags = SEGUN_ANCHURA(xor, anchura, a, b, fl, resultado), 1;
  if (!strcmp(instr, "neg")) return *rflags = SEGUN_ANCHURA(neg, anchura, a, fl, resultado), 1;
  if (!strcmp(instr, "not")) return *rflags = SEGUN_ANCHURA(not, anchura, a, fl, resultado), 1;
  if (!strcmp(instr, "shl")) return *rflags = SEGUN_ANCHURA(shl, anchura, a, (uint8_t)b, fl, resultado), 1;
  if (!strcmp(instr, "shr")) return *rflags = SEGUN_ANCHURA(shr, anchura, a, (uint8_t)b, fl, resultado), 1;
  if (!strcmp(instr, "sar")) return *rflags = SEGUN_ANCHURA(sar, anchura, a, (uint8_t)b, fl, resultado), 1;
  if (!strcmp(instr, "rol")) return *rflags = SEGUN_ANCHURA(rol, anchura, a, (uint8_t)b, fl, resultado), 1;
  if (!strcmp(instr, "ror")) return *rflags = SEGUN_ANCHURA(ror, anchura, a, (uint8_t)b, fl, resultado), 1;
  if (!strcmp(instr, "mul")) return *rflags = SEGUN_ANCHURA(mul, anchura, a, b, fl, resultado, alto), 2;
  if (!strcmp(instr, "imul")) return *rflags = SEGUN_ANCHURA(imul, anchura, a, b, fl, resultado, alto), 2;
  if (!strcmp(instr, "div")) return *rflags = SEGUN_ANCHURA(div, anchura, a, b, fl, resultado, alto), 2;
  if (!strcmp(instr, "idiv")) return *rflags = SEGUN_ANCHURA(idiv, anchura, a, b, fl, resultado, alto), 2;
  int sx = !strcmp(instr, "movsx");
  if (sx || !strcmp(instr, "movzx")) {
    int clave = anchura * 100 + hasta;
    switch (clave) {
      case 816: *rflags = sx ? movsx8_16(a, fl, resultado) : movzx8_16(a, fl, resultado); return 1;
      case 832: *rflags = sx ? movsx8_32(a, fl, resultado) : movzx8_32(a, fl, resultado); return 1;
      case 864: *rflags = sx ? movsx8_64(a, fl, resultado) : movzx8_64(a, fl, resultado); return 1;
      case 1632: *rflags = sx ? movsx16_32(a, fl, resultado) : movzx16_32(a, fl, resultado); return 1;
      case 1664: *rflags = sx ? movsx16_64(a, fl, resultado) : movzx16_64(a, fl, resultado); return 1;
      case 3264: *rflags = sx ? movsx32_64(a, fl, resultado) : movzx32_64(a, fl, resultado); return 1;
      default: break;
    }
  }
  fprintf(stderr, "caso que no sé ejecutar: %s %d %d\n", instr, anchura, hasta);
  exit(2);
}

int main(void) {
  struct sigaction accion;
  memset(&accion, 0, sizeof accion);
  accion.sa_sigaction = al_dividir_mal;
  accion.sa_flags = SA_SIGINFO;
  sigemptyset(&accion.sa_mask);
  sigaction(SIGFPE, &accion, NULL);

  static char linea[256];
  static char salida[1 << 16];
  setvbuf(stdout, salida, _IOFBF, sizeof salida);
  while (fgets(linea, sizeof linea, stdin)) {
    char instr[16];
    int anchura, hasta;
    unsigned long long a, b;
    unsigned banderas;
    if (sscanf(linea, "%15s %d %d %llx %llx %x", instr, &anchura, &hasta, &a, &b, &banderas) != 6) {
      fprintf(stderr, "línea mal formada: %s", linea);
      return 2;
    }
    uint64_t resultado = 0, alto = 0, rflags = 0;
    if (sigsetjmp(salto, 1)) {
      printf("- - %llx 1\n", (unsigned long long)rflags_en_la_excepcion);
      continue;
    }
    int hay = ejecutar(instr, anchura, hasta, a, b, rflags_de(banderas), &resultado, &alto, &rflags);
    if (hay == 0) printf("- - %llx 0\n", (unsigned long long)rflags);
    else if (hay == 1) printf("%llx - %llx 0\n", (unsigned long long)resultado, (unsigned long long)rflags);
    else
      printf("%llx %llx %llx 0\n", (unsigned long long)resultado, (unsigned long long)alto,
             (unsigned long long)rflags);
  }
  return 0;
}
