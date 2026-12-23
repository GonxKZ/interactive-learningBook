#include <arpa/inet.h>
#include <linux/tcp.h>
#include <netinet/in.h>
#include <stdio.h>
#include <sys/socket.h>
#include <unistd.h>

int main(void) {
    struct sockaddr_in aqui = {
        .sin_family = AF_INET,
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
    };
    socklen_t mide = sizeof aqui;
    int puerta = socket(AF_INET, SOCK_STREAM, 0);
    int hueco = 32 * 1024, trozo = 1460;
    setsockopt(puerta, SOL_SOCKET, SO_RCVBUF, &hueco, sizeof hueco);
    bind(puerta, (struct sockaddr *)&aqui, sizeof aqui);
    listen(puerta, 1);
    getsockname(puerta, (struct sockaddr *)&aqui, &mide);

    int cliente = socket(AF_INET, SOCK_STREAM, 0);
    setsockopt(cliente, IPPROTO_TCP, TCP_MAXSEG, &trozo, sizeof trozo);
    connect(cliente, (struct sockaddr *)&aqui, sizeof aqui);
    int conexion = accept(puerta, nullptr, nullptr);

    static char letras[1460];
    long enviadas = 0, leidas = 0;
    for (int paso = 0; paso < 60; paso++) {
        if (paso < 40)
            enviadas += send(cliente, letras, sizeof letras, MSG_DONTWAIT);
        else if (leidas < enviadas)
            leidas += read(conexion, letras, sizeof letras);
        usleep(2000);
        struct tcp_info t;
        socklen_t n = sizeof t;
        getsockopt(cliente, IPPROTO_TCP, TCP_INFO, &t, &n);
        if (paso % 5 == 4)
            printf("escrito %6ld  leído %6ld  ventana %6u\n", enviadas, leidas, t.tcpi_snd_wnd);
    }
}
