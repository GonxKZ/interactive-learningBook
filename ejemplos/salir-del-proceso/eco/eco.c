#include <arpa/inet.h>
#include <sys/socket.h>
#include <unistd.h>

int main(void) {
    struct sockaddr_in aqui = {
        .sin_family = AF_INET,
        .sin_port = htons(7777),
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
    };
    int puerta = socket(AF_INET, SOCK_STREAM, 0);
    if (bind(puerta, (struct sockaddr *)&aqui, sizeof aqui) < 0) return 1;
    listen(puerta, 16);

    int cliente = accept(puerta, nullptr, nullptr);
    char trozo[512];
    ssize_t n;
    while ((n = read(cliente, trozo, sizeof trozo)) > 0)
        write(cliente, trozo, n);
    close(cliente);
    close(puerta);
}
