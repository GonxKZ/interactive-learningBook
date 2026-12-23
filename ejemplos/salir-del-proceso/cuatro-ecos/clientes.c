#include "red.h"

// Todos mandan y después todos leen, MENSAJES veces.
int main(void) {
    struct sockaddr_in alli = direccion();
    int s[CLIENTES];
    char trozo[LARGO] = "hola";
    for (int i = 0; i < CLIENTES; i++) {
        s[i] = socket(AF_INET, SOCK_STREAM, 0);
        while (connect(s[i], (struct sockaddr *)&alli, sizeof alli) < 0) {
            close(s[i]);
            usleep(1000);
            s[i] = socket(AF_INET, SOCK_STREAM, 0);
        }
    }
    int vueltas = 0;
    for (int m = 0; m < MENSAJES; m++) {
        for (int i = 0; i < CLIENTES; i++) write(s[i], trozo, LARGO);
        for (int i = 0; i < CLIENTES; i++)
            vueltas += recv(s[i], trozo, LARGO, MSG_WAITALL) == LARGO;
    }
    for (int i = 0; i < CLIENTES; i++) close(s[i]);
    printf("%d mensajes de ida y vuelta\n", vueltas);
}
