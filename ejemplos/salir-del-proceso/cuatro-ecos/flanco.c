#include <sys/epoll.h>
#include "red.h"

int main(void) {
    int puerta = abrir_puerta();
    int vigia = epoll_create1(0);
    for (int i = 0; i < CLIENTES; i++) {
        int cliente = accept(puerta, nullptr, nullptr);
        fcntl(cliente, F_SETFL, O_NONBLOCK); // que read no espere nunca
        struct epoll_event e = {.events = EPOLLIN | EPOLLET,
                                .data.fd = cliente};
        epoll_ctl(vigia, EPOLL_CTL_ADD, cliente, &e);
    }

    struct epoll_event listos[CLIENTES];
    char trozo[LARGO];
    int quedan = CLIENTES;
    // region: servir
    while (quedan > 0) {
        int cuantos = epoll_wait(vigia, listos, CLIENTES, -1);
        for (int i = 0; i < cuantos; i++) {
            int cliente = listos[i].data.fd;
            ssize_t n;
            while ((n = read(cliente, trozo, LARGO)) > 0)
                write(cliente, trozo, n);
            if (n == 0) close(cliente), quedan--;
            // si no, es un −1 con EAGAIN: ya no queda nada
        }
    }
    // endregion
}
