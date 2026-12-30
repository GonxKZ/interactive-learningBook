#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>

// La misma función de cambiar de pila que en las corutinas.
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

enum { PILA = 64 * 1024 };

// region: continuacion
typedef struct {
    void *resto;         // la pila en la que quedó lo que falta por hacer
    int valor, usada;
} continuacion;

void continua(continuacion *k, int valor) {
    if (k->usada) {
        puts("esta continuación ya se ha usado");
        exit(1);
    }
    k->usada = 1;
    k->valor = valor;
    void *se_abandona;
    cambia(&se_abandona, k->resto);
}

static int (*funcion)(continuacion *);
static continuacion *de_ahora;

static void entra(void) {
    continuacion *k = de_ahora;
    continua(k, funcion(k));     // si vuelve sin usarla, es como usarla
}

int llama_con_el_resto(int (*f)(continuacion *), continuacion *k) {
    char *memoria = mmap(NULL, PILA, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    void **cima = (void **)(memoria + PILA) - 1;
    *--cima = (void *)entra;
    *k = (continuacion){0};
    funcion = f;
    de_ahora = k;
    cambia(&k->resto, cima - 6); // aquí se guarda el resto y se sigue en otra pila
    munmap(memoria, PILA);
    return k->valor;
}
// endregion

// region: producto
static int numeros[] = {2, 3, 0, 5, 7};
static int productos;

static int multiplica(int i, int n, continuacion *k) {
    if (i == n) return 1;
    if (numeros[i] == 0) continua(k, 0);
    int resto = multiplica(i + 1, n, k);
    productos++;
    return numeros[i] * resto;
}

static int los_dos(continuacion *k) { return multiplica(0, 2, k); }
static int los_cinco(continuacion *k) { return multiplica(0, 5, k); }

int main(void) {
    continuacion k;
    printf("los dos primeros: %d", llama_con_el_resto(los_dos, &k));
    printf(", con %d productos\n", productos);
    productos = 0;
    printf("los cinco: %d", llama_con_el_resto(los_cinco, &k));
    printf(", con %d productos\n", productos);
    continua(&k, 8);
}
// endregion
