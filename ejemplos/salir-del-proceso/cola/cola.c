#include <arpa/inet.h>
#include <stdio.h>
#include <sys/socket.h>
#include <unistd.h>

int main(void) {
    struct sockaddr_in aqui = {
        .sin_family = AF_INET,
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
    };
    socklen_t largo = sizeof aqui;
    int puerta = socket(AF_INET, SOCK_STREAM, 0);
    bind(puerta, (struct sockaddr *)&aqui, sizeof aqui); // puerto 0: uno libre
    getsockname(puerta, (struct sockaddr *)&aqui, &largo);
    listen(puerta, 2);

    // Nadie llama a accept. Seis clientes lo intentan.
    int dentro = 0;
    for (int i = 0; i < 6; i++) {
        int s = socket(AF_INET, SOCK_STREAM | SOCK_NONBLOCK, 0);
        connect(s, (struct sockaddr *)&aqui, sizeof aqui);
        usleep(50000);
        bool conectado = write(s, "hola", 4) == 4;
        printf("cliente %d: %s\n", i + 1,
               conectado ? "conectado, y ha mandado 4 bytes" : "sigue esperando");
        dentro += conectado;
    }
    printf("%d conectados y ningún accept\n", dentro);
}
