/*
 * Ejecuta los programas de la mesa `errores` con memoria de verdad. Se compila cuatro veces, una por
 * protección: con -DCONFIADO usa el asignador sin comprobaciones de la mesa; con -fsanitize=address o
 * -fsanitize=memory, el malloc de cada sanitizador, y sus avisos se recogen con sus propias funciones.
 *
 * Entrada: un programa por línea. Salida: una línea por programa, con lo que ha dado cada instrucción:
 * la dirección de lo pedido, lo leído, y el aviso si lo hay. Cada programa va en su propio proceso.
 */
#define _GNU_SOURCE
#include <fcntl.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

#if defined(__has_feature)
#if __has_feature(memory_sanitizer)
#define CON_MSAN 1
#endif
#if __has_feature(address_sanitizer)
#define CON_ASAN 1
#endif
#endif
#ifdef __SANITIZE_ADDRESS__
#define CON_ASAN 1
#endif

static int salida;
static char *variables[26];

static void decir(const char *texto) { (void)!write(salida, texto, strlen(texto)); }
static void decir_numero(const char *delante, unsigned long long valor) {
  char texto[64];
  snprintf(texto, sizeof texto, "%s%llx", delante, valor);
  decir(texto);
}

#ifdef CONFIADO
/* El mismo asignador que `confiado.ts`: cabecera de 8 bytes con el tamaño y listas LIFO por tamaño. */
enum { TERRENO = 256, MAYOR_EN_LISTA = 96 };
static _Alignas(16) unsigned char terreno[TERRENO];
static uint64_t cima, cabezas[MAYOR_EN_LISTA / 8 + 1];

static void fuera(void) {
  decir(" !terreno");
  _exit(0);
}
static unsigned char *en(uint64_t donde, uint64_t bytes) {
  if (donde > TERRENO || donde + bytes > TERRENO) fuera();
  return terreno + donde;
}
static void *pedir(size_t bytes) {
  uint64_t mide = (bytes + 7) / 8 * 8, datos = cabezas[mide / 8];
  if (datos != 0) {
    memcpy(&cabezas[mide / 8], en(datos, 8), 8);
    return terreno + datos;
  }
  if (cima + 8 + mide > TERRENO) return NULL;
  memcpy(terreno + cima, &mide, 8);
  datos = cima + 8;
  cima = datos + mide;
  return terreno + datos;
}
static void liberar(void *puntero) {
  if (puntero == NULL) return;
  uint64_t datos = (uint64_t)((unsigned char *)puntero - terreno), mide;
  memcpy(&mide, en(datos - 8, 8), 8);
  if (mide == 0 || mide > MAYOR_EN_LISTA || mide % 8 != 0) return;
  memcpy(en(datos, 8), &cabezas[mide / 8], 8);
  cabezas[mide / 8] = datos;
}
static uint64_t direccion(const char *puntero) {
  return puntero == NULL ? 0 : (uint64_t)((const unsigned char *)puntero - terreno);
}
#else
#define pedir malloc
#define liberar free
static uint64_t direccion(const char *puntero) { return (uintptr_t)puntero; }
#endif

#ifdef CON_ASAN
extern const char *__asan_get_report_description(void);
extern void *__asan_get_report_address(void);
extern int __lsan_do_recoverable_leak_check(void);
extern void __sanitizer_set_report_fd(void *);
void __asan_on_error(void) {
  decir(" !");
  decir(__asan_get_report_description());
  decir_numero("@", (uintptr_t)__asan_get_report_address());
  _exit(0);
}
/* Los bytes de sombra del bloque recién pedido, desde 16 bytes antes hasta 16 después. */
static void decir_sombra(const char *puntero, size_t bytes) {
  const unsigned char *sombra = (const unsigned char *)(((uintptr_t)puntero >> 3) + 0x7fff8000);
  char texto[4];
  decir("=");
  for (long i = -2; i < (long)((bytes + 7) / 8) + 2; i++) {
    unsigned char valor;
    __asm__ volatile("movb %1, %0" : "=r"(valor) : "m"(sombra[i]));
    snprintf(texto, sizeof texto, "%02x", valor);
    decir(texto);
  }
}
#endif
#ifdef CON_MSAN
#include <sanitizer/msan_interface.h>
extern void __sanitizer_set_report_fd(void *);
#endif

static uint64_t leer(const char *sitio, int ancho) {
  switch (ancho) {
    case 1: return *(const uint8_t *)sitio;
    case 2: return *(const uint16_t *)sitio;
    default: return *(const uint32_t *)sitio;
  }
}
static void escribir(char *sitio, int ancho, uint64_t valor) {
  switch (ancho) {
    case 1: *(uint8_t *)sitio = (uint8_t)valor; break;
    case 2: *(uint16_t *)sitio = (uint16_t)valor; break;
    case 4: *(uint32_t *)sitio = (uint32_t)valor; break;
    default: *(uint64_t *)sitio = valor;
  }
}
static char *tocar(char *puntero, long desde, size_t bytes) {
#ifdef CONFIADO
  if (puntero == NULL) {
    decir(" !nulo");
    _exit(0);
  }
  return (char *)en(direccion(puntero) + (uint64_t)desde, bytes);
#else
  /* Un puntero nulo se usa tal cual: también se quiere saber qué dice de él cada sanitizador. */
  (void)bytes;
  return (char *)((uintptr_t)puntero + (uintptr_t)desde);
#endif
}

static void ejecutar(char *linea) {
  char *resto = NULL;
  for (char *orden = strtok_r(linea, ";", &resto); orden != NULL; orden = strtok_r(NULL, ";", &resto)) {
    char clase = 0, una = 'a', otra = 'a', texto[64] = "";
    long desde = 0;
    int ancho = 0;
    unsigned long long valor = 0;
    size_t bytes = 0;
    sscanf(orden, "%c", &clase);
    switch (clase) {
      case 'P': {
        sscanf(orden, "P%c%zu", &una, &bytes);
        char *nuevo = pedir(bytes);
        variables[una - 'a'] = nuevo;
        decir_numero(" ", direccion(nuevo));
#ifdef CON_ASAN
        decir_sombra(nuevo, bytes);
#endif
        break;
      }
      case 'F':
        sscanf(orden, "F%c", &una);
        liberar(variables[una - 'a']);
        decir(" ok");
        break;
      case 'C':
        sscanf(orden, "C%c%c", &una, &otra);
        variables[una - 'a'] = variables[otra - 'a'];
        decir(" ok");
        break;
      case 'N':
        sscanf(orden, "N%c", &una);
        variables[una - 'a'] = NULL;
        decir(" ok");
        break;
      case 'W':
        sscanf(orden, "W%c%ld,%d,%llu", &una, &desde, &ancho, &valor);
        escribir(tocar(variables[una - 'a'], desde, (size_t)ancho), ancho, valor);
        decir(" ok");
        break;
      case 'T':
        sscanf(orden, "T%c%63s", &una, texto);
        for (char *cada = texto; *cada; cada++) if (*cada == '_') *cada = ' ';
        strcpy(tocar(variables[una - 'a'], 0, strlen(texto) + 1), texto);
        decir(" ok");
        break;
      case 'R': {
        sscanf(orden, "R%c%ld,%d", &una, &desde, &ancho);
        uint64_t leido = leer(tocar(variables[una - 'a'], desde, (size_t)ancho), ancho);
        if (leido) __asm__ volatile("" ::: "memory"); /* La decisión es lo que mira MemorySanitizer. */
#ifdef CON_MSAN
        __msan_unpoison(&leido, sizeof leido);
#endif
        decir_numero(" =", leido);
        break;
      }
      case 'K':
      case 'L': {
        /* La cuenta de punteros de `tomar` y `soltar`, en los 4 primeros bytes del bloque. */
        sscanf(orden + 1, "%c", &una);
        char *cuenta = tocar(variables[una - 'a'], 0, 4);
        uint64_t queda = leer(cuenta, 4);
        if (queda) __asm__ volatile("" ::: "memory");
        queda = (uint32_t)(queda + (clase == 'K' ? 1 : (uint32_t)-1));
        escribir(cuenta, 4, queda);
        if (clase == 'L' && queda == 0) liberar(variables[una - 'a']);
        decir(" ok");
        break;
      }
      case 'S': {
        sscanf(orden, "S%c%ld,%c", &una, &desde, &otra);
#ifdef CONFIADO
        escribir(tocar(variables[una - 'a'], desde, 8), 8, direccion(variables[otra - 'a']));
#else
        *(char **)tocar(variables[una - 'a'], desde, 8) = variables[otra - 'a'];
#endif
        decir(" ok");
        break;
      }
      case 'E':
#ifdef CON_ASAN
        __sanitizer_set_report_fd((void *)(uintptr_t)salida);
        decir(" fin\n");
        __lsan_do_recoverable_leak_check();
#else
        decir(" fin");
#endif
        return;
    }
  }
}

int main(void) {
  static char linea[1 << 14], recibido[1 << 16];
  while (fgets(linea, sizeof linea, stdin) != NULL) {
    linea[strcspn(linea, "\n")] = 0;
    int tubo[2];
    if (pipe(tubo) != 0) return 1;
    fflush(stdout);
    pid_t hijo = fork();
    if (hijo == 0) {
      close(tubo[0]);
      salida = tubo[1];
      dup2(open("/dev/null", O_WRONLY), 2);
#ifdef CON_MSAN
      __sanitizer_set_report_fd((void *)(uintptr_t)salida);
#endif
      ejecutar(linea);
      _exit(0);
    }
    close(tubo[1]);
    size_t total = 0;
    ssize_t leido;
    while ((leido = read(tubo[0], recibido + total, sizeof recibido - 1 - total)) > 0) total += (size_t)leido;
    recibido[total] = 0;
    close(tubo[0]);
    waitpid(hijo, NULL, 0);
    /* MemorySanitizer escribe su informe detrás de lo que ya había en la línea. */
    const char *visto = strstr(recibido, "MemorySanitizer: SEGV") ? " !SEGV"
                        : strstr(recibido, "use-of-uninitialized-value") ? " !use-of-uninitialized-value" : "";
    if (*visto) {
      char *informe = strstr(recibido, "=="), *senal = strstr(recibido, "MemorySanitizer:");
      *(senal < informe ? senal : informe) = 0;
    }
    /* Del informe de fugas solo interesa cuánto se ha perdido y cómo. */
    char *resto = NULL, *primera = strtok_r(recibido, "\n", &resto);
    printf("%s%s", primera == NULL ? "" : primera, visto);
    for (char *otra = strtok_r(NULL, "\n", &resto); otra != NULL; otra = strtok_r(NULL, "\n", &resto)) {
      unsigned long bytes = 0, bloques = 0;
      if (sscanf(otra, "Direct leak of %lu byte(s) in %lu", &bytes, &bloques) == 2) printf(" directa:%lu/%lu", bytes, bloques);
      if (sscanf(otra, "Indirect leak of %lu byte(s) in %lu", &bytes, &bloques) == 2) printf(" indirecta:%lu/%lu", bytes, bloques);
    }
    printf("\n");
  }
  return 0;
}
