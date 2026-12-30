#include <arpa/inet.h>
#include <linux/tcp.h>
#include <netinet/in.h>
#include <stdio.h>
#include <sys/socket.h>

int main(void) {
    struct sockaddr_in aqui = {
        .sin_family = AF_INET,
        .sin_port = htons(7777),
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
    };
    int si = 1, trozo = 1460;

    int puerta = socket(AF_INET, SOCK_STREAM, 0);
    setsockopt(puerta, IPPROTO_TCP, TCP_SAVE_SYN, &si, sizeof si);
    bind(puerta, (struct sockaddr *)&aqui, sizeof aqui);
    listen(puerta, 1);

    int cliente = socket(AF_INET, SOCK_STREAM, 0);
    setsockopt(cliente, IPPROTO_TCP, TCP_MAXSEG, &trozo, sizeof trozo);
    connect(cliente, (struct sockaddr *)&aqui, sizeof aqui);

    int conexion = accept(puerta, nullptr, nullptr);
    unsigned char bytes[128];
    socklen_t cuantos = sizeof bytes;
    getsockopt(conexion, IPPROTO_TCP, TCP_SAVED_SYN, bytes, &cuantos);

    for (unsigned i = 0; i < cuantos; i++)
        printf("%02x%s", bytes[i], i % 20 == 19 ? "\n" : " ");

    // El formato de archivo que lee tcpdump: una cabecera y cada paquete.
    unsigned cabecera[] = {0xa1b2c3d4, 0x00040002, 0, 0, 65535, 101};
    unsigned ficha[] = {0, 0, cuantos, cuantos};
    FILE *f = fopen("primero.pcap", "w");
    fwrite(cabecera, sizeof cabecera, 1, f);
    fwrite(ficha, sizeof ficha, 1, f);
    fwrite(bytes, cuantos, 1, f);
    fclose(f);
}
