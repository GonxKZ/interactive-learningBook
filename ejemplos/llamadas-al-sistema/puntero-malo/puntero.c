#include <stdio.h>
#include <unistd.h>

int main(void) {
    const char *malo = (const char *)8; // ahí no hay nada
    long escritos = write(1, malo, 5);
    perror("write");
    fprintf(stderr, "ha devuelto %ld y sigo vivo\n", escritos);
    fprintf(stderr, "ahora lo leo yo\n");
    fprintf(stderr, "%c\n", *malo);
}
