#include <stdio.h>
#include <unistd.h>

long mi_write(int donde, const void *que, unsigned long cuantos); // en mi_write.s

int main(void) {
    puts("hola"); // la biblioteca, que guarda el texto y lo manda cuando le parece
    fflush(stdout); // que lo mande ya
    write(1, "hola\n", 5); // la biblioteca, sin guardar nada
    mi_write(1, "hola\n", 5); // sin biblioteca
}
