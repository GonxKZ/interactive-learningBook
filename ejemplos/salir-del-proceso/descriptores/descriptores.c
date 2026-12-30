#include <arpa/inet.h>
#include <errno.h>
#include <stdio.h>
#include <string.h>
#include <sys/epoll.h>
#include <sys/resource.h>
#include <sys/socket.h>
#include <unistd.h>

int main(void) {
    struct sockaddr_in aqui = {
        .sin_family = AF_INET,
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
    };
    socklen_t largo = sizeof aqui;
    int puerta = socket(AF_INET, SOCK_STREAM, 0);
    bind(puerta, (struct sockaddr *)&aqui, sizeof aqui);
    getsockname(puerta, (struct sockaddr *)&aqui, &largo);
    listen(puerta, 16);
    int vigia = epoll_create1(0);
    struct epoll_event e = {.events = EPOLLIN};
    epoll_ctl(vigia, EPOLL_CTL_ADD, puerta, &e);
    int s = socket(AF_INET, SOCK_STREAM, 0);
    connect(s, (struct sockaddr *)&aqui, sizeof aqui);

    // region: lleno
    struct rlimit tope;
    getrlimit(RLIMIT_NOFILE, &tope);
    printf("puedo tener abiertos %lu\n", (unsigned long)tope.rlim_cur);
    while (dup(0) >= 0) {} // se gastan todos los que quedan

    for (int i = 0; i < 3; i++) {
        int avisos = epoll_wait(vigia, &e, 1, 1000);
        int cliente = accept(puerta, nullptr, nullptr);
        printf("avisos %d, accept devuelve %d: %s\n", avisos, cliente,
               strerror(errno));
    }
    // endregion
}
