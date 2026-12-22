#include <stdio.h>
#include <sys/io.h> // de aquí sale outb

int main(void) {
    fprintf(stderr, "voy a mandar una orden al puerto 0x1f7\n");
    outb(0x30, 0x1f7);
    fprintf(stderr, "orden enviada\n");
}
