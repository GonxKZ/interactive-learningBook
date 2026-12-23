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

    static char letras[1 << 20];
    puts("escritos  leídos  sin salir  ventana");
    long escritos = 0, leidos = 0;
    for (int paso = 0; paso < 10; paso++) {
        if (paso < 6) {  // los seis primeros pasos escribe el cliente
            ssize_t n = send(cliente, letras, 16'000, MSG_DONTWAIT);
            if (n > 0) escritos += n;
        } else {  // y en los demás lee el servidor
            leidos += recv(conexion, letras, 32'000, MSG_DONTWAIT);
        }
        usleep(100'000);
        struct tcp_info t;
        socklen_t n = sizeof t;
        getsockopt(cliente, IPPROTO_TCP, TCP_INFO, &t, &n);
        printf("%8ld  %6ld  %9u  %7u\n", escritos, leidos,
               t.tcpi_notsent_bytes, t.tcpi_snd_wnd);
    }
}
