#include <arpa/inet.h>
#include <linux/tcp.h>
#include <netinet/in.h>
#include <stdio.h>
#include <sys/socket.h>
#include <unistd.h>

enum { SEGMENTO = 1460 };
static int servidor, cliente;

static struct tcp_info mirar(void) {
    struct tcp_info t = {0};
    socklen_t n = sizeof t;
    getsockopt(servidor, IPPROTO_TCP, TCP_INFO, &t, &n);
    return t;
}

// Manda unos cuantos segmentos y espera a que el otro lado los confirme todos.
static void mandar(unsigned segmentos) {
    static char letras[1000 * SEGMENTO];
    long faltan = write(servidor, letras, segmentos * SEGMENTO);
    while (faltan > 0) faltan -= read(cliente, letras, faltan);
    while (mirar().tcpi_unacked > 0) usleep(100);
    printf("van %3u segmentos, y la ventana queda en %u\n", segmentos,
           mirar().tcpi_snd_cwnd);
}

int main(void) {
    struct sockaddr_in aqui = {
        .sin_family = AF_INET,
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
    };
    socklen_t mide = sizeof aqui;
    int trozo = SEGMENTO;
    int puerta = socket(AF_INET, SOCK_STREAM, 0);
    bind(puerta, (struct sockaddr *)&aqui, sizeof aqui);
    listen(puerta, 1);
    getsockname(puerta, (struct sockaddr *)&aqui, &mide);
    cliente = socket(AF_INET, SOCK_STREAM, 0);
    setsockopt(cliente, IPPROTO_TCP, TCP_MAXSEG, &trozo, sizeof trozo);
    connect(cliente, (struct sockaddr *)&aqui, sizeof aqui);
    servidor = accept(puerta, nullptr, nullptr);

    for (int i = 0; i < 3; i++) mandar(mirar().tcpi_snd_cwnd);
    puts("tres segundos sin mandar nada");
    sleep(3);
    mandar(1);
}
