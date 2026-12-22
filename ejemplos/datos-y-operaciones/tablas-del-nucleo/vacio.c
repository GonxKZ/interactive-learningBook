#include <errno.h>
#include <stdio.h>
#include <string.h>
#include <sys/epoll.h>
#include <unistd.h>

int main(void) {
    char sitio[8];
    int espera = epoll_create1(0);
    ssize_t n = read(espera, sitio, 8);
    printf("read devuelve %zd: %s\n", n, strerror(errno));
}
