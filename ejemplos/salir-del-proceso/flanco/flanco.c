#include <stdio.h>
#include <string.h>
#include <sys/epoll.h>
#include <sys/socket.h>
#include <unistd.h>

int main(int argc, char **argv) {
    bool por_flanco = argc > 1 && strcmp(argv[1], "flanco") == 0;
    int par[2];
    socketpair(AF_UNIX, SOCK_STREAM, 0, par);
    int vigia = epoll_create1(0);
    struct epoll_event aviso = {.events = EPOLLIN};
    if (por_flanco) aviso.events |= EPOLLET;
    epoll_ctl(vigia, EPOLL_CTL_ADD, par[0], &aviso);

    write(par[1], "0123456789", 10);
    for (int i = 0; i < 4; i++) {
        char trozo[4];
        int avisos = epoll_wait(vigia, &aviso, 1, 50); // 50 ms como mucho
        ssize_t n = avisos ? read(par[0], trozo, sizeof trozo) : 0;
        printf("avisos %d, leo %zd\n", avisos, n);
    }
}
