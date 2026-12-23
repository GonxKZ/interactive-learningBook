#include <stdio.h>
#include <sys/epoll.h>
#include <sys/socket.h>
#include <unistd.h>

void probar(const char *nombre, unsigned modo) {
    int par[2];
    char trozo[4];
    socketpair(AF_UNIX, SOCK_STREAM, 0, par);
    int vigia = epoll_create1(0);
    struct epoll_event pido = {.events = EPOLLIN | modo}, aviso;
    epoll_ctl(vigia, EPOLL_CTL_ADD, par[0], &pido);

    write(par[1], "0123456789", 10);
    printf("%s:", nombre);
    for (int i = 0; i < 4; i++) {
        int avisos = epoll_wait(vigia, &aviso, 1, 50); // 50 ms como mucho
        ssize_t n = avisos ? read(par[0], trozo, sizeof trozo) : 0;
        printf("  avisos %d, leo %zd;", avisos, n);
    }
    printf("\n");
}

int main(void) {
    probar("por nivel ", 0);
    probar("por flanco", EPOLLET);
}
