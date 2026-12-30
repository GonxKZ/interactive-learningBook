#include <stdatomic.h>
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>

enum { MENSAJES = 1000, BYTES = 64, HUECOS = 8 };

// region: anillo
struct anillo {
    _Atomic unsigned cabeza;     // por dónde va el que lee
    _Atomic unsigned cola;       // por dónde va el que escribe
    char hueco[HUECOS][BYTES];
};

void meter(struct anillo *a, const char *mensaje) {
    unsigned cola = a->cola;
    while (cola - a->cabeza == HUECOS) {} // lleno: espera
    memcpy(a->hueco[cola % HUECOS], mensaje, BYTES);
    a->cola = cola + 1;
}

void sacar(struct anillo *a, char *mensaje) {
    unsigned cabeza = a->cabeza;
    while (a->cola == cabeza) {} // vacío: espera
    memcpy(mensaje, a->hueco[cabeza % HUECOS], BYTES);
    a->cabeza = cabeza + 1;
}
// endregion

int main(int argc, char **argv) {
    bool por_el_par = argc > 1 && strcmp(argv[1], "par") == 0;
    int par[2];
    socketpair(AF_UNIX, SOCK_STREAM, 0, par);
    struct anillo *a = mmap(nullptr, sizeof *a, PROT_READ | PROT_WRITE,
                            MAP_SHARED | MAP_ANONYMOUS, -1, 0);
    char mensaje[BYTES] = {0};
    if (fork() == 0) { // el hijo escribe
        for (int i = 0; i < MENSAJES; i++) {
            mensaje[0] = (char)(i % 100);
            if (por_el_par) write(par[1], mensaje, BYTES);
            else meter(a, mensaje);
        }
        _exit(0);
    }
    long suma = 0;
    for (int i = 0; i < MENSAJES; i++) { // el padre lee
        if (por_el_par) recv(par[0], mensaje, BYTES, MSG_WAITALL);
        else sacar(a, mensaje);
        suma += mensaje[0];
    }
    wait(nullptr);
    printf("%d mensajes, suma %ld\n", MENSAJES, suma);
}
