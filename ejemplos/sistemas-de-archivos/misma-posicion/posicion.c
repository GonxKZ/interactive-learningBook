#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

static char siguiente(int fd) {
    char letra = '?';
    if (read(fd, &letra, 1) < 0) perror("read");
    return letra;
}

int main() {
    int a = open("alfabeto.txt", O_RDONLY);
    int b = open("alfabeto.txt", O_RDONLY);
    int c = dup(a);

    printf("a lee %c\n", siguiente(a));
    printf("a lee %c\n", siguiente(a));
    printf("b lee %c\n", siguiente(b));
    printf("c lee %c\n", siguiente(c));

    lseek(a, 20, SEEK_SET);
    printf("tras mover a, c lee %c y b lee %c\n", siguiente(c), siguiente(b));
}
