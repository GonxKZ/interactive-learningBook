/*
 * Pregunta a Linux qué hace con cada operación de memoria.
 *
 * Inventa secuencias al azar para un proceso y, si se tercia, su hijo: reservar regiones anónimas o de un
 * archivo, privadas o compartidas; leer y escribir páginas; fork; MADV_DONTNEED; munmap. Después de cada
 * una escribe los fallos menores y mayores de getrusage, lo que se leyó o la señal que llegó, y cuánto dan
 * Rss y Pss en /proc/<pid>/smaps para esas regiones, en los dos procesos. mincore dice qué páginas del archivo
 * están en la memoria.
 *
 *   gcc -O2 -Wall -Wextra -o linux linux.c && ./linux <semilla> <primera> <secuencias> <operaciones> <archivo>
 *
 * Cada secuencia depende solo de la semilla y de su número, así que se puede repetir una suelta.
 * <archivo> se crea; tiene que estar en un disco (en tmpfs no hay fallos mayores). Las páginas enormes se
 * apagan con prctl. Con MADV_RANDOM, cada lectura del disco trae una sola página; lo que no se puede apagar
 * sin ser root es que Linux enchufe de paso las vecinas que ya están en la memoria (16 páginas).
 *
 *   S                                              empieza una secuencia
 *   R <proceso> <región> <a|f> <p|c> <rw|r> <páginas> <primera página> <página del archivo>
 *   L <proceso> <región> <página>                    leer
 *   E <proceso> <región> <página> <valor>            escribir
 *   O <proceso> <región> <página> <cuántas>          MADV_DONTNEED
 *   M <proceso> <región>                             munmap
 *   F                                              fork: el proceso 1 es el hijo del 0
 *   X                                              el hijo termina
 *   C <página>                                     otro programa lee esa página del archivo
 *   = <menores> <mayores> <valor|SEGV|BUS|-> <rss 0> <pss 0> <rss 1> <pss 1> <caché>   en KiB y en bits
 */
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <setjmp.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/prctl.h>
#include <sys/resource.h>
#include <sys/wait.h>
#include <unistd.h>

#define PAGINA 4096ul
#define BASE 0x200000000000ul
#define SEPARACION (1ul << 22) /* dos tablas de las últimas, para que alguna región pase de una a otra */
#define REGIONES 4
#define PAGINAS_DEL_ARCHIVO 24

static int archivo;
static uint8_t *mirilla; /* el archivo entero, proyectado para mincore y nunca tocado */

static _Noreturn void morir(const char *que) {
  perror(que);
  exit(1);
}
static uint64_t azar;
static uint64_t tirar(void) {
  uint64_t z = (azar += 0x9e3779b97f4a7c15ull);
  z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ull;
  z = (z ^ (z >> 27)) * 0x94d049bb133111ebull;
  return z ^ (z >> 31);
}
static unsigned entre(unsigned n) { return tirar() % n; }

typedef struct {
  char que;
  int region, pagina, cuantas, desde, valor, compartida, escribir, anonima, en_archivo;
} Orden;
typedef struct {
  long menores, mayores;
  int valor, senal;
} Respuesta;

static uint8_t *donde(int region, int pagina) { return (uint8_t *)(BASE + region * SEPARACION + pagina * PAGINA); }

static sigjmp_buf vuelta;
static void al_fallar(int senal) { siglongjmp(vuelta, senal); }

/* Solo lo que hay entre los dos getrusage cuenta, y no toca más memoria que la de la orden. */
static Respuesta cumplir(const Orden *o) {
  Respuesta r = {0};
  struct rusage antes, despues;
  uint8_t *p = donde(o->region, o->pagina);
  volatile int valor = -1;
  getrusage(RUSAGE_SELF, &antes);
  int senal = sigsetjmp(vuelta, 1);
  if (!senal) switch (o->que) {
      case 'R': {
        int banderas = (o->compartida ? MAP_SHARED : MAP_PRIVATE) | MAP_FIXED_NOREPLACE | (o->anonima ? MAP_ANONYMOUS : 0);
        void *z = mmap(donde(o->region, o->desde), o->cuantas * PAGINA, PROT_READ | (o->escribir ? PROT_WRITE : 0), banderas,
                       o->anonima ? -1 : archivo, o->anonima ? 0 : o->en_archivo * PAGINA);
        if (z == MAP_FAILED) morir("mmap");
        if (madvise(z, o->cuantas * PAGINA, MADV_RANDOM)) morir("madvise");
        break;
      }
      case 'L':
        valor = *(volatile uint8_t *)p;
        break;
      case 'E':
        *(volatile uint8_t *)p = o->valor;
        break;
      case 'O':
        if (madvise(p, o->cuantas * PAGINA, MADV_DONTNEED)) morir("MADV_DONTNEED");
        break;
      case 'M':
        if (munmap(donde(o->region, o->desde), o->cuantas * PAGINA)) morir("munmap");
        break;
    }
  getrusage(RUSAGE_SELF, &despues);
  r.menores = despues.ru_minflt - antes.ru_minflt;
  r.mayores = despues.ru_majflt - antes.ru_majflt;
  r.valor = valor;
  r.senal = senal;
  return r;
}

/* Se repite hasta que medir no cuesta ningún fallo: la pila y los datos ya están en su sitio. */
static void calentar(void) {
  const Orden nada = {.que = '-'}, mala = {.que = 'L', .region = REGIONES + 1};
  for (int i = 0; i < 4; i++) {
    cumplir(&nada);
    cumplir(&mala);
  }
}

/* Rss y Pss de las regiones de prueba, en KiB. */
static void mirar_smaps(pid_t pid, long *rss, long *pss) {
  static char ruta[64], texto[1 << 18];
  *rss = *pss = 0;
  snprintf(ruta, sizeof ruta, "/proc/%d/smaps", pid);
  int fd = open(ruta, O_RDONLY);
  if (fd < 0) morir(ruta);
  size_t largo = 0;
  for (ssize_t n; (n = read(fd, texto + largo, sizeof texto - 1 - largo)) > 0;) largo += n;
  close(fd);
  texto[largo] = 0;
  int nuestra = 0;
  for (char *linea = strtok(texto, "\n"); linea; linea = strtok(NULL, "\n")) {
    unsigned long a, b;
    if (sscanf(linea, "%lx-%lx ", &a, &b) == 2)
      nuestra = a >= BASE && b <= BASE + REGIONES * SEPARACION;
    else if (nuestra && !strncmp(linea, "Rss:", 4))
      *rss += atol(linea + 4);
    else if (nuestra && !strncmp(linea, "Pss:", 4))
      *pss += atol(linea + 4);
  }
}

static void escribir_archivo(void) {
  static uint8_t pagina[PAGINA];
  for (int i = 0; i < PAGINAS_DEL_ARCHIVO; i++) {
    memset(pagina, 100 + i, PAGINA);
    if (pwrite(archivo, pagina, PAGINA, i * PAGINA) != (ssize_t)PAGINA) morir("pwrite");
  }
}
static unsigned en_la_cache(void) {
  unsigned char v[PAGINAS_DEL_ARCHIVO];
  unsigned bits = 0;
  if (mincore(mirilla, PAGINAS_DEL_ARCHIVO * PAGINA, v)) morir("mincore");
  for (int i = 0; i < PAGINAS_DEL_ARCHIVO; i++) bits |= (v[i] & 1u) << i;
  return bits;
}
static void vaciar_cache(void) {
  for (int intento = 0; intento < 50; intento++) {
    if (fdatasync(archivo)) morir("fdatasync");
    posix_fadvise(archivo, 0, 0, POSIX_FADV_DONTNEED);
    if (!en_la_cache()) return;
    usleep(1000);
  }
  morir("no se vacía la caché del archivo");
}

typedef struct {
  int hay, anonima, compartida, escribir, desde, paginas, en_archivo;
} Region;

int main(int argc, char **argv) {
  if (argc != 6)
    return fprintf(stderr, "uso: %s <semilla> <primera> <secuencias> <operaciones> <archivo>\n", argv[0]), 2;
  uint64_t semilla = strtoull(argv[1], NULL, 0);
  long primera = atol(argv[2]), secuencias = atol(argv[3]), operaciones = atol(argv[4]);
  if (prctl(PR_SET_THP_DISABLE, 1, 0, 0, 0)) morir("prctl");
  archivo = open(argv[5], O_RDWR | O_CREAT | O_TRUNC | O_CLOEXEC, 0600);
  if (archivo < 0) morir(argv[5]);
  escribir_archivo();
  posix_fadvise(archivo, 0, 0, POSIX_FADV_RANDOM);
  mirilla = mmap(NULL, PAGINAS_DEL_ARCHIVO * PAGINA, PROT_READ, MAP_SHARED, archivo, 0);
  if (mirilla == MAP_FAILED) morir("mmap");
  static uint8_t otra_pila[1 << 16];
  memset(otra_pila, 1, sizeof otra_pila);
  sigaltstack(&(stack_t){.ss_sp = otra_pila, .ss_size = sizeof otra_pila}, NULL);
  struct sigaction accion = {.sa_handler = al_fallar, .sa_flags = SA_ONSTACK};
  sigaction(SIGSEGV, &accion, NULL);
  sigaction(SIGBUS, &accion, NULL);
  calentar();

  int sucio = 1;
  for (long s = primera; s < primera + secuencias; s++) {
    azar = semilla << 32 | (uint64_t)s;
    azar = tirar();
    if (sucio) escribir_archivo();
    sucio = 0;
    vaciar_cache();
    puts("S");
    Region regiones[2][REGIONES] = {0};
    pid_t hijo = 0;
    int ida[2], venida[2];
    for (long i = 0; i < operaciones; i++) {
      int quien = hijo ? entre(2) : 0, z = entre(REGIONES), dado = entre(100);
      Region *region = &regiones[quien][z];
      Orden o = {.region = z};
      Respuesta r = {.valor = -1};
      if (!region->hay || dado < 3) {
        if (dado < 90 && !region->hay) {
          *region = (Region){.hay = 1,
                         .anonima = entre(2),
                         .compartida = entre(3) == 0,
                         .escribir = entre(5) != 0,
                         .desde = entre(3) ? entre(20) : 500 + entre(16),
                         .paginas = 1 + entre(10),
                         .en_archivo = entre(PAGINAS_DEL_ARCHIVO)};
          if (region->anonima) region->en_archivo = 0;
          o = (Orden){'R', z, 0, region->paginas, region->desde, 0, region->compartida, region->escribir, region->anonima, region->en_archivo};
          printf("R %d %d %c %c %s %d %d %d\n", quien, z, region->anonima ? 'a' : 'f', region->compartida ? 'c' : 'p',
                 region->escribir ? "rw" : "r", region->paginas, region->desde, region->en_archivo);
        } else { /* una dirección que no es de nadie */
          o.que = 'L', o.pagina = 900 + entre(10);
          printf("L %d %d %d\n", quien, z, o.pagina);
        }
      } else if (dado < 42) {
        o.que = 'L', o.pagina = region->desde + entre(region->paginas);
        printf("L %d %d %d\n", quien, z, o.pagina);
      } else if (dado < 76) {
        o.que = 'E', o.pagina = region->desde + entre(region->paginas), o.valor = 1 + entre(90);
        if (!region->anonima && region->compartida) sucio = 1;
        printf("E %d %d %d %d\n", quien, z, o.pagina, o.valor);
      } else if (dado < 83) {
        int primera = entre(region->paginas);
        o.que = 'O', o.pagina = region->desde + primera, o.cuantas = 1 + entre(region->paginas - primera);
        printf("O %d %d %d %d\n", quien, z, o.pagina, o.cuantas);
      } else if (dado < 87) {
        o.que = 'M', o.desde = region->desde, o.cuantas = region->paginas;
        region->hay = 0;
        printf("M %d %d\n", quien, z);
      } else if (dado < 93) {
        o.que = 'C', o.pagina = entre(PAGINAS_DEL_ARCHIVO);
        printf("C %d\n", o.pagina);
      } else if (!hijo) {
        o.que = 'F';
        puts("F");
      } else {
        o.que = 'X';
        puts("X");
      }

      if (o.que == 'C') {
        static uint8_t copia[PAGINA];
        if (pread(archivo, copia, PAGINA, o.pagina * PAGINA) < 0) morir("pread");
      } else if (o.que == 'F') {
        fflush(stdout);
        if (pipe2(ida, O_CLOEXEC) || pipe2(venida, O_CLOEXEC)) morir("pipe");
        if ((hijo = fork()) < 0) morir("fork");
        if (!hijo) {
          prctl(PR_SET_PDEATHSIG, SIGKILL);
          close(ida[1]);
          calentar();
          if (write(venida[1], &r, sizeof r) != sizeof r) _exit(1);
          while (read(ida[0], &o, sizeof o) == sizeof o) {
            r = cumplir(&o);
            if (write(venida[1], &r, sizeof r) != sizeof r) _exit(1);
          }
          _exit(0);
        }
        close(ida[0]);
        if (read(venida[0], &r, sizeof r) != sizeof r) morir("hijo");
        memcpy(regiones[1], regiones[0], sizeof regiones[0]);
        calentar();
      } else if (o.que == 'X') {
        close(ida[1]);
        close(venida[0]);
        close(venida[1]);
        waitpid(hijo, NULL, 0);
        hijo = 0;
      } else if (quien) {
        if (write(ida[1], &o, sizeof o) != sizeof o || read(venida[0], &r, sizeof r) != sizeof r) morir("hijo");
      } else {
        r = cumplir(&o);
      }

      long rss[2] = {0}, pss[2] = {0};
      mirar_smaps(getpid(), &rss[0], &pss[0]);
      if (hijo) mirar_smaps(hijo, &rss[1], &pss[1]);
      printf("= %ld %ld ", r.menores, r.mayores);
      if (r.senal)
        printf("%s", r.senal == SIGBUS ? "BUS" : "SEGV");
      else if (r.valor >= 0)
        printf("%d", r.valor);
      else
        printf("-");
      printf(" %ld %ld %ld %ld %x\n", rss[0], pss[0], rss[1], pss[1], en_la_cache());
    }
    if (hijo) {
      close(ida[1]);
      close(venida[0]);
      close(venida[1]);
      waitpid(hijo, NULL, 0);
    }
    for (int z = 0; z < REGIONES; z++) munmap(donde(z, 0), SEPARACION);
  }
  return 0;
}
