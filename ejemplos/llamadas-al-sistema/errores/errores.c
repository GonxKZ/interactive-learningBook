#include <errno.h>
#include <stdio.h>
#include <unistd.h>

long mi_write(int donde, const void *que, unsigned long cuantos); // en mi_write.s

int main(void) {
    long mio = mi_write(7, "hola\n", 5); // nadie ha abierto el 7
    printf("mi_write devuelve %ld\n", mio);
    long suyo = write(7, "hola\n", 5);
    printf("write devuelve %ld y errno vale %d\n", suyo, errno);
}
