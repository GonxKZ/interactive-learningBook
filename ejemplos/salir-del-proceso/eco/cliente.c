#include <arpa/inet.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>

int main(void) {
    struct sockaddr_in alli = {
        .sin_family = AF_INET,
        .sin_port = htons(7777),
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
    };
    int s = socket(AF_INET, SOCK_STREAM, 0);
    while (connect(s, (struct sockaddr *)&alli, sizeof alli) < 0) {
        close(s); // el servidor todavía no escucha: se intenta otra vez
        usleep(1000);
        s = socket(AF_INET, SOCK_STREAM, 0);
    }
    const char *frases[] = {"uno", "dos", "tres"};
    char vuelta[512];
    for (int i = 0; i < 3; i++) {
        write(s, frases[i], strlen(frases[i]));
        ssize_t n = read(s, vuelta, sizeof vuelta);
        printf("mando %s, vuelve %.*s\n", frases[i], (int)n, vuelta);
    }
    close(s);
}
