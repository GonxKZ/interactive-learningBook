#include <stdio.h>
#include <unistd.h>

int main(void) {
    const char *malo = (const char *)8; // ahí no hay nada
    long escritos = write(1, malo, 5);
    perror("primera");
    fprintf(stderr, "segunda: write ha devuelto %ld\n", escritos);
    fprintf(stderr, "tercera: ahí pone %c\n", *malo);
    fprintf(stderr, "cuarta\n");
}
