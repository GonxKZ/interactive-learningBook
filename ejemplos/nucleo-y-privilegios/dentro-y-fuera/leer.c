#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

int main(void) {
    int ceros = open("/dev/zero", O_RDONLY); // un archivo que da ceros sin fin
    static char trozo[65536];
    long leidos = 0;
    for (int i = 0; i < 100000; i++) leidos += read(ceros, trozo, sizeof trozo);
    printf("%ld bytes\n", leidos);
}
