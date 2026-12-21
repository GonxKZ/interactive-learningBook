/*
 * Programa de referencia IEEE 754 en C23 para contrastar el motor de `lab01/coma-flotante`.
 *
 * Compilar con:
 *   gcc -std=c23 -O2 -frounding-math -Wall -Wextra -Werror -o flotante flotante.c -lm
 *
 * Recibe: flotante <formato:0|1|2> <modo:0|1|2|3> <operacion:0|1|2|3> <semilla_u64> <muestras_u64> <con_fronteras:0|1>
 * Escribe en stdout los resultados binarios como uint64_t little-endian (un uint64_t por caso):
 * primero todos los pares frontera (si con_fronteras=1) y después `muestras` pares sorteados con el
 * mismo splitmix64 que `casos.ts`.
 */
#include <fenv.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static uint64_t estado_rng;

static inline uint64_t siguiente_rng(void) {
  estado_rng += UINT64_C(0x9e3779b97f4a7c15);
  uint64_t z = estado_rng;
  z = (z ^ (z >> 30)) * UINT64_C(0xbf58476d1ce4e5b9);
  z = (z ^ (z >> 27)) * UINT64_C(0x94d049bb133111eb);
  return z ^ (z >> 31);
}

typedef struct {
  int anchura;
  int bits_exp;
  int bits_frac;
  uint64_t sesgo;
  uint64_t exp_max;
  uint64_t mask_frac;
  uint64_t bit_signo;
  uint64_t max_finito;
  uint64_t inf_pos;
  uint64_t qnan;
  uint64_t snan;
  uint64_t mask_total;
} Formato;

static Formato crear_formato(int id) {
  Formato f;
  if (id == 0) {
    f.anchura = 16; f.bits_exp = 5; f.bits_frac = 10; f.sesgo = 15;
  } else if (id == 1) {
    f.anchura = 32; f.bits_exp = 8; f.bits_frac = 23; f.sesgo = 127;
  } else {
    f.anchura = 64; f.bits_exp = 11; f.bits_frac = 52; f.sesgo = 1023;
  }
  f.exp_max = (UINT64_C(1) << f.bits_exp) - 1;
  f.mask_frac = (UINT64_C(1) << f.bits_frac) - 1;
  f.bit_signo = UINT64_C(1) << (f.anchura - 1);
  f.inf_pos = f.exp_max << f.bits_frac;
  f.max_finito = ((f.exp_max - 1) << f.bits_frac) | f.mask_frac;
  f.qnan = f.inf_pos | (UINT64_C(1) << (f.bits_frac - 1));
  f.snan = f.inf_pos | UINT64_C(1);
  f.mask_total = f.anchura == 64 ? ~UINT64_C(0) : ((UINT64_C(1) << f.anchura) - 1);
  return f;
}

static size_t llenar_fronteras(Formato f, uint64_t out[32]) {
  uint64_t uno = f.sesgo << f.bits_frac;
  uint64_t dos = (f.sesgo + 1) << f.bits_frac;
  uint64_t medio = (f.sesgo - 1) << f.bits_frac;
  uint64_t min_norm = UINT64_C(1) << f.bits_frac;
  uint64_t pos[16] = {
    0, 1, 2, f.mask_frac, min_norm, min_norm | 1, medio, uno,
    uno | 1, uno | f.mask_frac, dos, f.max_finito - 1, f.max_finito,
    f.inf_pos, f.qnan, f.snan
  };
  for (size_t i = 0; i < 16; i++) {
    out[i] = pos[i];
    out[i + 16] = pos[i] | f.bit_signo;
  }
  return 32;
}

static inline void sortear_par(Formato f, uint64_t *a_out, uint64_t *b_out) {
  uint64_t bruto_a = siguiente_rng() & f.mask_total;
  uint64_t bruto_b = siguiente_rng() & f.mask_total;
  uint64_t selector = siguiente_rng() & 7;
  if (selector < 4) {
    *a_out = bruto_a;
    *b_out = bruto_b;
    return;
  }
  uint64_t signo_a = bruto_a & f.bit_signo;
  uint64_t signo_b = bruto_b & f.bit_signo;
  uint64_t frac_a = bruto_a & f.mask_frac;
  uint64_t frac_b = bruto_b & f.mask_frac;
  if (selector == 4) {
    uint64_t exp_a = (bruto_a >> f.bits_frac) & f.exp_max;
    int64_t delta = (int64_t)(siguiente_rng() & 7) - 3;
    int64_t exp_b_s = (int64_t)exp_a + delta;
    uint64_t exp_b = exp_b_s < 0 ? 0 : (uint64_t)exp_b_s > f.exp_max ? f.exp_max : (uint64_t)exp_b_s;
    *a_out = signo_a | (exp_a << f.bits_frac) | frac_a;
    *b_out = signo_b | (exp_b << f.bits_frac) | frac_b;
    return;
  }
  if (selector == 5) {
    uint64_t exp_a = siguiente_rng() & 3;
    uint64_t exp_b = siguiente_rng() & 3;
    *a_out = signo_a | (exp_a << f.bits_frac) | frac_a;
    *b_out = signo_b | (exp_b << f.bits_frac) | frac_b;
    return;
  }
  if (selector == 6) {
    uint64_t base = f.exp_max - 3;
    uint64_t exp_a = base + (siguiente_rng() & 3);
    uint64_t exp_b = base + (siguiente_rng() & 3);
    *a_out = signo_a | (exp_a << f.bits_frac) | frac_a;
    *b_out = signo_b | (exp_b << f.bits_frac) | frac_b;
    return;
  }
  int64_t exp_a_s = (int64_t)f.sesgo + ((int64_t)(siguiente_rng() & 31) - 16);
  if (exp_a_s < 1) exp_a_s = 1;
  if ((uint64_t)exp_a_s > f.exp_max - 1) exp_a_s = (int64_t)(f.exp_max - 1);
  uint64_t exp_a = (uint64_t)exp_a_s;
  uint64_t salto = (uint64_t)(f.bits_frac - 2) + (siguiente_rng() & 7);
  uint64_t exp_b = exp_a > salto ? exp_a - salto : 0;
  *a_out = signo_a | (exp_a << f.bits_frac) | frac_a;
  *b_out = signo_b | (exp_b << f.bits_frac) | frac_b;
}

static inline uint64_t operar_f16(int op, uint64_t a_bits, uint64_t b_bits) {
  uint16_t a16 = (uint16_t)a_bits;
  uint16_t b16 = (uint16_t)b_bits;
  volatile _Float16 fa, fb;
  memcpy((void *)&fa, &a16, 2);
  memcpy((void *)&fb, &b16, 2);
  _Float16 r = op == 0 ? fa + fb : op == 1 ? fa - fb : op == 2 ? fa * fb : fa / fb;
  uint16_t out;
  memcpy(&out, &r, 2);
  return (uint64_t)out;
}

static inline uint64_t operar_f32(int op, uint64_t a_bits, uint64_t b_bits) {
  uint32_t a32 = (uint32_t)a_bits;
  uint32_t b32 = (uint32_t)b_bits;
  volatile float fa, fb;
  memcpy((void *)&fa, &a32, 4);
  memcpy((void *)&fb, &b32, 4);
  float r = op == 0 ? fa + fb : op == 1 ? fa - fb : op == 2 ? fa * fb : fa / fb;
  uint32_t out;
  memcpy(&out, &r, 4);
  return (uint64_t)out;
}

static inline uint64_t operar_f64(int op, uint64_t a_bits, uint64_t b_bits) {
  volatile double fa, fb;
  memcpy((void *)&fa, &a_bits, 8);
  memcpy((void *)&fb, &b_bits, 8);
  double r = op == 0 ? fa + fb : op == 1 ? fa - fb : op == 2 ? fa * fb : fa / fb;
  uint64_t out;
  memcpy(&out, &r, 8);
  return out;
}

static inline uint64_t evaluar(int fmt_id, int op, uint64_t a, uint64_t b) {
  if (fmt_id == 0) return operar_f16(op, a, b);
  if (fmt_id == 1) return operar_f32(op, a, b);
  return operar_f64(op, a, b);
}

int main(int argc, char **argv) {
  if (argc != 7) {
    fprintf(stderr, "Uso: %s <fmt> <modo> <op> <semilla> <muestras> <fronteras>\n", argv[0]);
    return 2;
  }
  int fmt_id = atoi(argv[1]);
  int modo_id = atoi(argv[2]);
  int op_id = atoi(argv[3]);
  estado_rng = strtoull(argv[4], NULL, 10);
  uint64_t muestras = strtoull(argv[5], NULL, 10);
  int con_fronteras = atoi(argv[6]);

  const int modos[4] = {FE_TONEAREST, FE_TOWARDZERO, FE_UPWARD, FE_DOWNWARD};
  if (fmt_id < 0 || fmt_id > 2 || modo_id < 0 || modo_id > 3 || op_id < 0 || op_id > 3) {
    return 2;
  }
  if (fesetround(modos[modo_id]) != 0) {
    fprintf(stderr, "fesetround fallo\n");
    return 1;
  }

  Formato fmt = crear_formato(fmt_id);
  uint64_t bufer[4096];
  size_t usados = 0;

  if (con_fronteras) {
    uint64_t bordes[32];
    size_t n = llenar_fronteras(fmt, bordes);
    for (size_t i = 0; i < n; i++) {
      for (size_t j = 0; j < n; j++) {
        bufer[usados++] = evaluar(fmt_id, op_id, bordes[i], bordes[j]);
        if (usados == 4096) {
          if (fwrite(bufer, sizeof(uint64_t), usados, stdout) != usados) return 1;
          usados = 0;
        }
      }
    }
  }

  for (uint64_t k = 0; k < muestras; k++) {
    uint64_t a, b;
    sortear_par(fmt, &a, &b);
    bufer[usados++] = evaluar(fmt_id, op_id, a, b);
    if (usados == 4096) {
      if (fwrite(bufer, sizeof(uint64_t), usados, stdout) != usados) return 1;
      usados = 0;
    }
  }
  if (usados > 0) {
    if (fwrite(bufer, sizeof(uint64_t), usados, stdout) != usados) return 1;
  }
  return 0;
}
