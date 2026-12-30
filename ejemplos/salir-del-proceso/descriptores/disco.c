#include <fcntl.h>
#include <stdio.h>
#include <sys/epoll.h>

int main(void) {
    int archivo = open("disco.c", O_RDONLY);
    int vigia = epoll_create1(0);
    struct epoll_event e = {.events = EPOLLIN};
    if (epoll_ctl(vigia, EPOLL_CTL_ADD, archivo, &e) < 0) perror("epoll_ctl");
}
