#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int main(void) {
    FILE *notas = fopen("notas", "w");
    fprintf(notas, "con fprintf\n");

    int fd = open("diario", O_WRONLY | O_CREAT | O_TRUNC, 0600);
    if (write(fd, "con write\n", 10) != 10) return 1;

    abort(); // el programa muere aquí, sin cerrar nada
}
