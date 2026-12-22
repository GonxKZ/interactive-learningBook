// Apunta cada trozo de memoria dinámica que pide y libera un programa, para que el depurador sepa en
// cada línea cuáles existen. Se carga antes que la biblioteca de C (LD_PRELOAD) y se pone delante de
// malloc, calloc, realloc, free y los demás. No escribe en ningún archivo ni abre ningún descriptor:
// guarda los apuntes en su propia memoria, y GDB los lee de ahí.
//
// Con cada apunte va «quien», la dirección desde la que se llamó. Sirve para distinguir lo que pide el
// programa de lo que pide la biblioteca de C para sí misma, como el búfer de printf.
//
// Hace dos cosas más:
//  - deja la salida con búfer de línea, como la tiene un programa en una terminal: así cada línea aparece
//    en el instante en que se escribe, y no todas juntas al terminar;
//  - si ESTRATOS_RELLENO dice un byte, llena con él la memoria nueva. Lo que conserve ese byte más tarde
//    es que nadie lo ha escrito. calloc no lo hace, porque su memoria empieza a cero.
#define _GNU_SOURCE
#include <dlfcn.h>
#include <errno.h>
#include <malloc.h>
#include <stdatomic.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

extern void *__libc_malloc(size_t);
extern void *__libc_calloc(size_t, size_t);
extern void *__libc_realloc(void *, size_t);
extern void *__libc_memalign(size_t, size_t);
extern void __libc_free(void *);

enum { APUNTES = 1 << 16 };

struct apunte {
    uint64_t pedido;  // La dirección que se entrega; 0 si solo se libera.
    uint64_t bytes;
    uint64_t quien;
    uint64_t liberado;  // La dirección que se libera; 0 si solo se pide.
};

struct apunte estratos_apuntes[APUNTES];
atomic_uint estratos_cuantos;
static int relleno = -1;
// Quién ha llamado a operator new, que es quien pide de verdad lo que después pide malloc.
static _Thread_local void *quien_llama_a_new;

static void apuntar(void *pedido, size_t bytes, void *quien, void *liberado) {
    unsigned cual = atomic_fetch_add(&estratos_cuantos, 1);
    if (cual < APUNTES)
        estratos_apuntes[cual] = (struct apunte){(uintptr_t)pedido, bytes, (uintptr_t)quien, (uintptr_t)liberado};
}

static void rellenar(void *bloque, size_t desde) {
    size_t hay = malloc_usable_size(bloque);
    if (relleno >= 0 && desde < hay) memset((char *)bloque + desde, relleno, hay - desde);
}

static void *entregar(void *bloque, size_t bytes, void *quien) {
    if (quien_llama_a_new != NULL) quien = quien_llama_a_new;
    quien_llama_a_new = NULL;
    if (bloque == NULL) return NULL;
    rellenar(bloque, 0);
    apuntar(bloque, bytes, quien, NULL);
    return bloque;
}

__attribute__((constructor)) static void empezar(void) {
    const char *byte = getenv("ESTRATOS_RELLENO");
    if (byte != NULL) relleno = (int)strtol(byte, NULL, 16);
    unsetenv("ESTRATOS_RELLENO");
    unsetenv("LD_PRELOAD");
    setvbuf(stdout, NULL, _IOLBF, BUFSIZ);
}

void *malloc(size_t bytes) { return entregar(__libc_malloc(bytes), bytes, __builtin_return_address(0)); }

void *calloc(size_t cuantos, size_t cada_uno) {
    void *bloque = __libc_calloc(cuantos, cada_uno);
    if (bloque != NULL) apuntar(bloque, cuantos * cada_uno, __builtin_return_address(0), NULL);
    return bloque;
}

void *realloc(void *anterior, size_t bytes) {
    size_t habia = anterior == NULL ? 0 : malloc_usable_size(anterior);
    void *bloque = __libc_realloc(anterior, bytes);
    if (bloque != NULL) rellenar(bloque, habia);
    if (bloque != NULL || (bytes == 0 && anterior != NULL)) apuntar(bloque, bytes, __builtin_return_address(0), anterior);
    return bloque;
}

void *memalign(size_t alineacion, size_t bytes) {
    return entregar(__libc_memalign(alineacion, bytes), bytes, __builtin_return_address(0));
}

void *aligned_alloc(size_t alineacion, size_t bytes) {
    return entregar(__libc_memalign(alineacion, bytes), bytes, __builtin_return_address(0));
}

int posix_memalign(void **destino, size_t alineacion, size_t bytes) {
    if (alineacion % sizeof(void *) != 0 || alineacion == 0 || (alineacion & (alineacion - 1)) != 0) return EINVAL;
    void *bloque = entregar(__libc_memalign(alineacion, bytes), bytes, __builtin_return_address(0));
    if (bloque == NULL) return ENOMEM;
    *destino = bloque;
    return 0;
}

void free(void *bloque) {
    if (bloque != NULL) apuntar(NULL, 0, __builtin_return_address(0), bloque);
    __libc_free(bloque);
}

// Los operadores new de C++ están en libstdc++ y llaman a malloc. Aquí solo se anota quién los ha llamado;
// el trabajo lo hacen los de verdad, también lanzar bad_alloc si no queda memoria.
#define NEW(simbolo, parametros, tipos, valores)                       \
    void *simbolo parametros __asm__(#simbolo);                        \
    void *simbolo parametros {                                         \
        static void *(*de_verdad)tipos;                                \
        if (de_verdad == NULL) de_verdad = dlsym(RTLD_NEXT, #simbolo); \
        quien_llama_a_new = __builtin_return_address(0);               \
        return de_verdad valores;                                      \
    }

NEW(_Znwm, (size_t n), (size_t), (n))
NEW(_Znam, (size_t n), (size_t), (n))
NEW(_ZnwmRKSt9nothrow_t, (size_t n, const void *t), (size_t, const void *), (n, t))
NEW(_ZnamRKSt9nothrow_t, (size_t n, const void *t), (size_t, const void *), (n, t))
NEW(_ZnwmSt11align_val_t, (size_t n, size_t a), (size_t, size_t), (n, a))
NEW(_ZnamSt11align_val_t, (size_t n, size_t a), (size_t, size_t), (n, a))
