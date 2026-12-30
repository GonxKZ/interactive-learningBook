#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

// Lo que hace falta del recolector de Boehm, que está en libgc.
void GC_init(void);
void *GC_malloc(size_t cuantos);
void GC_gcollect(void);
int GC_invoke_finalizers(void);
typedef void (*final)(void *objeto, void *nombre);
void GC_register_finalizer(void *objeto, final que, void *nombre, final *antes, void **antes_nombre);

static void adios(void *objeto, void *nombre) {
    (void)objeto;
    printf("se va el %s\n", (char *)nombre);
}

// region: enteros
uintptr_t parece, no_parece;

__attribute__((noinline)) static void crea(void) {
    void *uno = GC_malloc(1000), *otro = GC_malloc(1000);
    GC_register_finalizer(uno, adios, "primero", NULL, NULL);
    GC_register_finalizer(otro, adios, "segundo", NULL, NULL);
    parece = (uintptr_t)uno;       // el mismo número que la dirección
    no_parece = ~(uintptr_t)otro;  // y este, con los bits al revés
}
// endregion

__attribute__((noinline)) static void ensucia(void) {
    volatile char pila[4096];
    (void)pila;
    for (int i = 0; i < 4096; i++) pila[i] = 0;
}

int main(void) {
    GC_init();
    // region: recoge
    crea();
    ensucia();  // para que no quede ninguna de las dos en la pila
    puts("primera vez");
    GC_gcollect();
    GC_invoke_finalizers();
    parece = 0;
    ensucia();
    puts("con el entero a cero");
    GC_gcollect();
    GC_invoke_finalizers();
    // endregion
}
