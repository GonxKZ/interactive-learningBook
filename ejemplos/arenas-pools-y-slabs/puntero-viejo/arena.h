#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#ifdef AVISAR
#include <sanitizer/asan_interface.h>
#else
#define ASAN_POISON_MEMORY_REGION(p, n)
#define ASAN_UNPOISON_MEMORY_REGION(p, n)
#endif

constexpr size_t CABIDA = 1024;
static unsigned char *zona;
static size_t avance = 0;

// region: arena
static void *pedir(size_t n) {
    n = (n + 15) & ~(size_t)15;
    if (n > CABIDA - avance) return nullptr;
    void *p = zona + avance;
    avance += n;
    ASAN_UNPOISON_MEMORY_REGION(p, n);
    return p;
}

static void vaciar(void) {
    avance = 0;
    ASAN_POISON_MEMORY_REGION(zona, CABIDA);
}
// endregion
