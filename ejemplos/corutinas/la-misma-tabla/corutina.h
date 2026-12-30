#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>

// region: cambia
// Guarda en la pila de ahora los registros que una función debe conservar,
// apunta en *deja dónde queda esa pila y sigue en la otra.
void cambia(void **deja, void *toma);
asm(R"(
cambia:
    push %rbp
    push %rbx
    push %r12
    push %r13
    push %r14
    push %r15
    mov  %rsp, (%rdi)
    mov  %rsi, %rsp
    pop  %r15
    pop  %r14
    pop  %r13
    pop  %r12
    pop  %rbx
    pop  %rbp
    ret
)");
// endregion

// region: corutina
enum { PILA = 64 * 1024 };

typedef struct {
    char *memoria;       // su pila
    void *suya, *de_quien_llama;
    void (*cuerpo)(void *);
    void *dato;
    int valor, acabada;
} corutina;

static corutina *actual;

static void arranca(void) {
    actual->cuerpo(actual->dato);
    actual->acabada = 1;
    cambia(&actual->suya, actual->de_quien_llama);
}

corutina *crea(void (*cuerpo)(void *), void *dato) {
    corutina *c = calloc(1, sizeof *c);
    c->memoria = mmap(NULL, PILA, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    void **cima = (void **)(c->memoria + PILA) - 1;
    *--cima = (void *)arranca;   // adonde saltará el primer ret
    c->suya = cima - 6;          // los seis registros, que valen cero
    c->cuerpo = cuerpo;
    c->dato = dato;
    return c;
}

int sigue(corutina *c) {         // vuelve cuando c cede o acaba, y una que ha acabado ya no puede seguir
    corutina *antes = actual;
    actual = c;
    cambia(&c->de_quien_llama, c->suya);
    actual = antes;
    return !c->acabada;
}

void cede(int valor) {           // se puede llamar desde cualquier función
    actual->valor = valor;
    cambia(&actual->suya, actual->de_quien_llama);
}

void tira(corutina *c) {
    munmap(c->memoria, PILA);
    free(c);
}
// endregion
