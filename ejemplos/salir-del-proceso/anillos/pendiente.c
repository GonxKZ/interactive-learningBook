#include <fcntl.h>
#include "anillo.h"

int main(void) {
    struct anillos a = abrir(8, 0);
    char del_tubo[8] = "", del_archivo[8] = "";
    int tubo[2];
    pipe(tubo); // vacío
    int archivo = open("/usr/include/stdio.h", O_RDONLY);
    pread(archivo, del_archivo, 2, 0); // para que ya esté en la memoria

    Entrada e = {.opcode = IORING_OP_READ, .len = 2};
    e.fd = tubo[0], e.addr = (unsigned long)del_tubo, e.user_data = 1;
    pedir(&a, e);
    e.fd = archivo, e.addr = (unsigned long)del_archivo, e.user_data = 2;
    pedir(&a, e);
    entrar(&a, 2, 0); // dos peticiones, y no espero a ninguna

    memset(a.entradas, 0xff, 2 * sizeof(Entrada)); // borro lo que pedí

    Respuesta r;
    while (recoger(&a, &r))
        printf("al volver ya está la %llu: %d bytes\n", r.user_data, r.res);
    write(tubo[1], "ya", 2);
    entrar(&a, 0, 1);
    while (recoger(&a, &r))
        printf("después llega la %llu: %d bytes\n", r.user_data, r.res);
    printf("del archivo, %s; del tubo, %s\n", del_archivo, del_tubo);
}
