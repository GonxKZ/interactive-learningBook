#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

void GC_init(void);
void *GC_malloc(size_t cuantos);
void GC_gcollect(void);
int GC_invoke_finalizers(void);
typedef void (*final)(void *objeto, void *nombre);
void GC_register_finalizer(void *objeto, final que, void *nombre, final *antes, void **antes_nombre);

static void adios(void *objeto, void *nombre) {
    (void)objeto;
    printf("se va el que se guardó como %s\n", (char *)nombre);
}

static uintptr_t nuevo(char *nombre) {
    void *objeto = GC_malloc(1000);
    GC_register_finalizer(objeto, adios, nombre, NULL, NULL);
    return (uintptr_t)objeto;
}

uintptr_t mitad, revuelto, dos_mitades[2];
constexpr uintptr_t clave = 0x5a5a5a5a5a5a;

__attribute__((noinline)) static void crea(void) {
    mitad = nuevo("p + 500") + 500;
    revuelto = nuevo("p ^ clave") ^ clave;
    uintptr_t partida = nuevo("dos mitades");
    dos_mitades[0] = partida >> 32;
    dos_mitades[1] = partida & 0xffffffff;
}

__attribute__((noinline)) static void ensucia(void) {
    volatile char pila[4096];
    (void)pila;
    for (int i = 0; i < 4096; i++) pila[i] = 0;
}

int main(void) {
    GC_init();
    crea();
    ensucia();
    GC_gcollect();
    GC_invoke_finalizers();
    puts("fin");
}
