#include <stdio.h>
#include <string.h>
#include <sys/socket.h>

int main(void) {
    if (socket(AF_INET, SOCK_STREAM, 0) < 0) perror("red");
    else puts("red: tengo un socket");

    char linea[128];
    FILE *estado = fopen("/proc/self/status", "r");
    while (fgets(linea, sizeof linea, estado))
        if (strncmp(linea, "Seccomp", 7) == 0 ||
            strncmp(linea, "NoNew", 5) == 0)
            fputs(linea, stdout);
}
