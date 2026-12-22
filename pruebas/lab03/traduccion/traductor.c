/*
 * Segundo traductor de direcciones, escrito a partir de las tablas de los manuales y sin mirar el motor:
 *
 *   x86-64-5   Intel SDM, volumen 3A, §5.5.4 (cinco niveles), §5.6 y §5.7
 *   sv39       RISC-V Privileged, §4.3.2 y §4.4
 *   aarch64    Armv8-A Address Translation, §3, §4.1, §7 y §8
 *
 * Inventa tablas y direcciones al azar, las traduce y escribe lo que ha hecho con el mismo formato que
 * mmu.c, que para x86-64 con cuatro niveles le pregunta al procesador de verdad.
 *
 *   gcc -O2 -Wall -Wextra -o traductor traductor.c && ./traductor <arquitectura> <semilla> <conjuntos> <accesos>
 *
 * En «F», los tres números son: en x86-64, vector, código de error y CR2; en sv39, scause, 0 y stval; en
 * aarch64, la clase de fallo (0 traducción, 1 bit de acceso, 2 permiso), su nivel y la dirección.
 */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef uint64_t u64;
enum { LECTURA, ESCRITURA, EJECUCION };
enum { WP = 1, NX = 2, SMEP = 4, SMAP = 8 };
typedef struct {
  int llega;
  u64 marco, a, b;
} Resultado;

/* splitmix64: el mismo azar con la misma semilla en cualquier máquina. */
static u64 azar;
static u64 tirar(void) {
  u64 z = (azar += 0x9e3779b97f4a7c15ull);
  z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ull;
  z = (z ^ (z >> 27)) * 0x94d049bb133111ebull;
  return z ^ (z >> 31);
}
static u64 entre(u64 n) { return tirar() % n; }
static int de_cada_cien(unsigned veces) { return entre(100) < veces; }

#define CUANTAS 5
#define TABLAS_POR_NIVEL 3
static const unsigned LINEAS[CUANTAS] = {0, 1, 200, 510, 511}, LINEAS_RAIZ[CUANTAS] = {0, 1, 255, 256, 511};
static int niveles;
static u64 memoria[5][TABLAS_POR_NIVEL][512];
static u64 marco_de(int nivel, unsigned cual) { return 0x100 + 0x10u * nivel + cual; }
/* Un puntero puede llevar a un marco donde no hay ninguna tabla: ahí solo hay ceros. */
static u64 *linea_en(u64 marco, unsigned linea) {
  static u64 ceros;
  u64 nivel = (marco - 0x100) >> 4, cual = marco & 15;
  if (marco < 0x100 || nivel >= 5 || cual >= TABLAS_POR_NIVEL) return ceros = 0, &ceros;
  return &memoria[nivel][cual][linea];
}
static u64 campo(u64 v, int alto, int bajo) { return v >> bajo & (~0ull >> (63 - alto + bajo)); }

/* ── x86-64 con cinco niveles ── */

static Resultado traducir_x86(u64 va, int que, int usuario, unsigned reglas) {
  /* §4.5.3 y §5.5.4: los bits 63 a 57 tienen que ser iguales al 56. */
  if (campo(va, 63, 56) != 0 && campo(va, 63, 56) != 0xff) return (Resultado){0, 0, 13, 0};
  u64 codigo = (que == ESCRITURA) << 1 | usuario << 2 | (que == EJECUCION && (reglas & (NX | SMEP))) << 4;
  u64 tabla = marco_de(0, 0), *usadas[5];
  int todas_rw = 1, todas_us = 1, alguna_xd = 0;
  for (int bajo = 48, n = 0;; bajo -= 9, n++) {
    u64 *e = usadas[n] = linea_en(tabla, campo(va, bajo + 8, bajo));
    if (!(*e & 1)) return (Resultado){0, 0, 14, codigo};
    int ps = *e >> 7 & 1, mapea = bajo == 12 || (ps && (bajo == 30 || bajo == 21));
    int reservado = campo(*e, 51, 48) != 0 || (*e >> 63 && !(reglas & NX)) || (ps && bajo >= 39) ||
                    (mapea && bajo == 30 && campo(*e, 29, 13)) || (mapea && bajo == 21 && campo(*e, 20, 13));
    if (reservado) return (Resultado){0, 0, 14, codigo | 9};
    todas_rw &= *e >> 1 & 1, todas_us &= *e >> 2 & 1, alguna_xd |= *e >> 63;
    if (!mapea) {
      *e |= 1 << 5;
      tabla = campo(*e, 51, 12);
      continue;
    }
    int si;
    if (usuario)
      si = todas_us && (que == LECTURA || (que == ESCRITURA ? todas_rw : !alguna_xd));
    else if (que == EJECUCION)
      si = !alguna_xd && !(todas_us && reglas & SMEP);
    else
      si = !(todas_us && reglas & SMAP) && (que == LECTURA || todas_rw || !(reglas & WP));
    if (!si) return (Resultado){0, 0, 14, codigo | 1};
    *e |= 1 << 5 | (que == ESCRITURA) << 6;
    return (Resultado){1, campo(*e, 51, bajo) << (bajo - 12) | (bajo > 12 ? campo(va, bajo - 1, 12) : 0), 0, 0};
  }
}
static u64 inventar_x86(int nivel) {
  u64 v = tirar() & 0xe78;
  v |= de_cada_cien(96) | de_cada_cien(88) << 1 | de_cada_cien(85) << 2 | (u64)de_cada_cien(8) << 63;
  if (nivel == 4) return v | (0x200 + entre(64)) << 12 | (de_cada_cien(3) ? 1ull << (48 + entre(4)) : 0);
  if (nivel >= 2 && de_cada_cien(25)) {
    int bits = nivel == 2 ? 30 : 21;
    return v | 1 << 7 | (1 + entre(6)) << bits | (de_cada_cien(10) ? 1ull << (13 + entre(bits - 13)) : 0);
  }
  if (nivel < 2 && de_cada_cien(2)) v |= 1 << 7;
  return v | marco_de(nivel + 1, entre(TABLAS_POR_NIVEL)) << 12;
}

/* ── RISC-V, Sv39 ── */

static Resultado traducir_sv39(u64 va, int que, int usuario, unsigned reglas) {
  u64 causa = que == EJECUCION ? 12 : que == LECTURA ? 13 : 15;
  Resultado fallo = {0, 0, causa, 0};
  int64_t con_signo = (int64_t)(va << 25) >> 25;
  if ((u64)con_signo != va) return fallo;
  u64 a = marco_de(0, 0);
  for (int i = 2; i >= 0; i--) {
    u64 *pte = linea_en(a, va >> (12 + 9 * i) & 511);
    int v = *pte & 1, r = *pte >> 1 & 1, w = *pte >> 2 & 1, x = *pte >> 3 & 1, u = *pte >> 4 & 1;
    if (!v || (!r && w) || *pte >> 54) return fallo;
    u64 ppn = *pte >> 10 & 0xfffffffffffull;
    if (!r && !x) {
      if (*pte & 0xd0) return fallo; /* D, A y U están reservados en un puntero */
      a = ppn;
      continue;
    }
    int permiso = que == LECTURA ? r : que == ESCRITURA ? w : x;
    int modo = usuario ? u : !u || (que != EJECUCION && !(reglas & SMAP));
    if (!permiso || !modo) return fallo;
    u64 bajos = (1ull << 9 * i) - 1;
    if (ppn & bajos) return fallo;
    *pte |= que == ESCRITURA ? 0xc0 : 0x40;
    return (Resultado){1, ppn | (va >> 12 & bajos), 0, 0};
  }
  return fallo;
}
static u64 inventar_sv39(int nivel) {
  u64 v = de_cada_cien(96) | (tirar() & 0x320), marco;
  int hoja = nivel == 2 ? !de_cada_cien(2) : de_cada_cien(25);
  if (hoja) {
    v |= (u64)(tirar() & 0xde);
    if (!de_cada_cien(15)) v |= 2;
    int bits = 9 * (2 - nivel);
    marco = nivel == 2 ? 0x200 + entre(64) : (1 + entre(6)) << bits | (de_cada_cien(10) ? 1ull << entre(bits) : 0);
  } else {
    marco = marco_de(nivel < 2 ? nivel + 1 : 2, entre(TABLAS_POR_NIVEL));
    if (de_cada_cien(3)) v |= 1ull << (6 + entre(2));
  }
  return v | marco << 10 | (de_cada_cien(2) ? 1ull << (54 + entre(10)) : 0);
}

/* ── AArch64 con páginas de 4 KiB ── */

static Resultado traducir_aarch64(u64 va, int que, int usuario, unsigned reglas) {
  (void)reglas;
  u64 arriba = va >> 48;
  if (arriba != 0 && arriba != 0xffff) return (Resultado){0, 0, 0, 0};
  u64 tabla = marco_de(0, arriba ? 1 : 0); /* TTBR1 o TTBR0 */
  for (int nivel = 0; nivel < 4; nivel++) {
    int bajo = 39 - 9 * nivel;
    u64 d = *linea_en(tabla, va >> bajo & 511);
    unsigned tipo = d & 3;
    if (nivel < 3 && tipo == 3) {
      tabla = campo(d, 47, 12);
      continue;
    }
    int bloque = tipo == 1 && (nivel == 1 || nivel == 2), pagina = tipo == 3 && nivel == 3;
    if (!bloque && !pagina) return (Resultado){0, 0, 0, nivel};
    if (!(d >> 10 & 1)) return (Resultado){0, 0, 1, nivel};
    unsigned ap = campo(d, 7, 6);
    int si;
    if (que == EJECUCION)
      si = !(d >> (usuario ? 54 : 53) & 1);
    else if (usuario)
      si = ap == 1 || (ap == 3 && que == LECTURA);
    else
      si = ap <= 1 || que == LECTURA;
    if (!si) return (Resultado){0, 0, 2, nivel};
    return (Resultado){1, campo(d, 47, bajo) << (bajo - 12) | (bajo > 12 ? campo(va, bajo - 1, 12) : 0), 0, 0};
  }
  abort();
}
static u64 inventar_aarch64(int nivel) {
  u64 atributos = tirar() & (0x3full << 54 | 1ull << 53 | 0xbfc);
  if (!de_cada_cien(8)) atributos |= 1 << 10;
  if (!de_cada_cien(20)) atributos |= 1 << 6;
  if (!de_cada_cien(20)) atributos &= ~(1ull << 7);
  int bloque = nivel == 3 ? de_cada_cien(3) : nivel > 0 ? de_cada_cien(25) : de_cada_cien(2);
  u64 tipo = de_cada_cien(4) ? entre(2) * 2 : bloque ? 1 : 3;
  if (nivel == 3) return atributos | tipo | (0x200 + entre(64)) << 12;
  if (bloque) return atributos | tipo | (1 + entre(6)) << (nivel == 2 ? 21 : 30);
  return tipo | marco_de(nivel + 1, entre(TABLAS_POR_NIVEL)) << 12;
}

/* ── El reparto ── */

static const struct {
  const char *nombre;
  int niveles, raices, bits;
  Resultado (*traducir)(u64, int, int, unsigned);
  u64 (*inventar)(int);
} ARQUITECTURAS[] = {{"x86-64-5", 5, 1, 57, traducir_x86, inventar_x86},
                     {"sv39", 3, 1, 39, traducir_sv39, inventar_sv39},
                     {"aarch64", 4, 2, 48, traducir_aarch64, inventar_aarch64}};

static unsigned linea_de(int nivel, unsigned i) { return nivel ? LINEAS[i] : LINEAS_RAIZ[i]; }
static void escribir_tablas(char letra, int raices) {
  printf("%c", letra);
  for (int nivel = 0; nivel < niveles; nivel++)
    for (int cual = 0; cual < (nivel ? TABLAS_POR_NIVEL : raices); cual++)
      for (unsigned i = 0; i < CUANTAS; i++) {
        unsigned linea = linea_de(nivel, i);
        printf(" %lx:%x:%lx", marco_de(nivel, cual), linea, memoria[nivel][cual][linea]);
      }
}

int main(int argc, char **argv) {
  if (argc != 5) return fprintf(stderr, "uso: %s <arquitectura> <semilla> <conjuntos> <accesos>\n", argv[0]), 2;
  int cual = 0;
  while (cual < 3 && strcmp(ARQUITECTURAS[cual].nombre, argv[1])) cual++;
  if (cual == 3) return fprintf(stderr, "no conozco %s\n", argv[1]), 2;
  azar = strtoull(argv[2], NULL, 0);
  long conjuntos = atol(argv[3]), accesos = atol(argv[4]);
  int bits = ARQUITECTURAS[cual].bits, raices = ARQUITECTURAS[cual].raices;
  niveles = ARQUITECTURAS[cual].niveles;
  static const char *const NOMBRES[] = {"lectura", "escritura", "ejecucion"};
  for (long c = 0; c < conjuntos; c++) {
    unsigned reglas = de_cada_cien(50) ? 15 : entre(16);
    for (int nivel = 0; nivel < niveles; nivel++)
      for (int t = 0; t < (nivel ? TABLAS_POR_NIVEL : raices); t++)
        for (unsigned i = 0; i < CUANTAS; i++) memoria[nivel][t][linea_de(nivel, i)] = ARQUITECTURAS[cual].inventar(nivel);
    escribir_tablas('T', raices);
    printf(" %x\n", reglas);
    for (long a = 0; a < accesos; a++) {
      u64 va = entre(4096);
      for (int nivel = 0; nivel < niveles; nivel++) va |= (u64)linea_de(nivel, entre(CUANTAS)) << (12 + 9 * (niveles - 1 - nivel));
      /* En AArch64 los bits de arriba no dependen del 47: dicen qué raíz se usa. */
      int altos = raices == 2 ? de_cada_cien(50) : (int)(va >> (bits - 1) & 1);
      if (altos) va |= ~0ull << bits;
      if (de_cada_cien(4)) va ^= 1ull << (bits - 1 + entre(65 - bits));
      int que = entre(3), usuario = entre(2);
      Resultado r = ARQUITECTURAS[cual].traducir(va, que, usuario, reglas);
      printf("A %s %c %lx ", NOMBRES[que], usuario ? 'u' : 's', va);
      if (r.llega)
        printf("M %lx\n", r.marco);
      else
        printf("F %ld %lx %lx\n", r.a, r.b, r.a == 13 && cual == 0 ? 0 : va);
    }
    escribir_tablas('D', raices);
    printf("\n");
  }
  return 0;
}
