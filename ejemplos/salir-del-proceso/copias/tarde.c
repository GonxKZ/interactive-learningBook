#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/sendfile.h>
#include <sys/socket.h>
#include <unistd.h>

int main(int argc, char **argv) {
    bool directo = argc > 1 && strcmp(argv[1], "sendfile") == 0;
    char trozo[4] = {0};
    int archivo = open("nota.txt", O_RDWR | O_CREAT | O_TRUNC, 0600);
    write(archivo, "sol", 3);
    lseek(archivo, 0, SEEK_SET);
    int par[2];
    socketpair(AF_UNIX, SOCK_STREAM, 0, par);

    if (directo) {
        sendfile(par[1], archivo, nullptr, 3);
    } else {
        read(archivo, trozo, 3);
        write(par[1], trozo, 3);
    }
    pwrite(archivo, "mar", 3, 0); // ya se ha enviado, y nadie ha leído

    recv(par[0], trozo, 3, 0);
    printf("llega «%s»\n", trozo);
}
