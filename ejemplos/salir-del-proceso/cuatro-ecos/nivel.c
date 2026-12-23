#include <sys/epoll.h>
#include "red.h"

int main(void) {
    int puerta = abrir_puerta();
    int vigia = epoll_create1(0);
    for (int i = 0; i < CLIENTES; i++) {
        int cliente = accept(puerta, nullptr, nullptr);
        struct epoll_event e = {.events = EPOLLIN, .data.fd = cliente};
        epoll_ctl(vigia, EPOLL_CTL_ADD, cliente, &e);
    }

    // region: servir
    struct epoll_event listos[CLIENTES];
    char trozo[LARGO];
    int quedan = CLIENTES;
    while (quedan > 0) {
        int cuantos = epoll_wait(vigia, listos, CLIENTES, -1);
        for (int i = 0; i < cuantos; i++) {
            int cliente = listos[i].data.fd;
            ssize_t n = read(cliente, trozo, LARGO);
            if (n > 0) write(cliente, trozo, n);
            else close(cliente), quedan--;
        }
    }
    // endregion
}
