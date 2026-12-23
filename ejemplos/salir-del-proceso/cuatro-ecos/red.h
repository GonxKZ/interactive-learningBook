#include <arpa/inet.h>
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>

#ifndef CLIENTES
#define CLIENTES 32
#endif
enum { MENSAJES = 3200 / CLIENTES, LARGO = 64 };

static struct sockaddr_in direccion(void) {
    return (struct sockaddr_in){
        .sin_family = AF_INET,
        .sin_port = htons(7777),
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
    };
}

static int abrir_puerta(void) {
    struct sockaddr_in aqui = direccion();
    int puerta = socket(AF_INET, SOCK_STREAM, 0);
    int si = 1;
    setsockopt(puerta, SOL_SOCKET, SO_REUSEADDR, &si, sizeof si);
    if (bind(puerta, (struct sockaddr *)&aqui, sizeof aqui) < 0) {
        perror("bind");
        _exit(1);
    }
    listen(puerta, CLIENTES);
    return puerta;
}
