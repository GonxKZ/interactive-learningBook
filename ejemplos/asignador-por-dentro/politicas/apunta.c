#include <fcntl.h>
#include <pthread.h>
#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

// Se carga antes que la biblioteca de C y apunta cada petición en un archivo. Un registro son dos
// números: la dirección y el tamaño pedido, o la dirección y un 0 si se libera.
extern void *__libc_malloc(size_t), *__libc_calloc(size_t, size_t), *__libc_realloc(void *, size_t);
extern void *__libc_memalign(size_t, size_t);
extern void __libc_free(void *);

static uint64_t bufer[8192];
static int llenos, archivo = -1;
static pthread_mutex_t cerrojo = PTHREAD_MUTEX_INITIALIZER;

static void vaciar(void) {
    const char *nombre = getenv("TRAZA");
    if (archivo == -1 && nombre != nullptr) archivo = open(nombre, O_WRONLY | O_CREAT | O_APPEND, 0644);
    if (write(archivo, bufer, (size_t)llenos * 8) == -1) archivo = -1;
    llenos = 0;
}

static void apuntar(void *p, size_t bytes) {
    pthread_mutex_lock(&cerrojo);
    bufer[llenos++] = (uint64_t)(uintptr_t)p;
    bufer[llenos++] = bytes;
    if (llenos == 8192) vaciar();
    pthread_mutex_unlock(&cerrojo);
}

void *malloc(size_t n) {
    void *p = __libc_malloc(n);
    if (p != nullptr) apuntar(p, n == 0 ? 1 : n);
    return p;
}

void *calloc(size_t n, size_t mide) {
    void *p = __libc_calloc(n, mide);
    if (p != nullptr) apuntar(p, n * mide == 0 ? 1 : n * mide);
    return p;
}

void *realloc(void *viejo, size_t n) {
    void *p = __libc_realloc(viejo, n);
    if (p != nullptr) {
        if (viejo != nullptr) apuntar(viejo, 0);
        apuntar(p, n == 0 ? 1 : n);
    }
    return p;
}

void *aligned_alloc(size_t alinea, size_t n) {
    void *p = __libc_memalign(alinea, n);
    if (p != nullptr) apuntar(p, n);
    return p;
}

void *memalign(size_t alinea, size_t n) { return aligned_alloc(alinea, n); }

int posix_memalign(void **donde, size_t alinea, size_t n) {
    *donde = aligned_alloc(alinea, n);
    return *donde == nullptr ? 12 : 0;
}

void free(void *p) {
    if (p != nullptr) apuntar(p, 0);
    __libc_free(p);
}

[[gnu::destructor]] static void al_final(void) { vaciar(); }
