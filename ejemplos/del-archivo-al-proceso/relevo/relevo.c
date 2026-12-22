#include <stdio.h>
#include <unistd.h>

int contador = 42;

int main(int argc, char *argv[]) {
    printf("%s: proceso %d, contador vale %d\n", argv[0], getpid(),
           contador);
    contador = 99;
    if (argc > 1) execl(argv[1], "el segundo", nullptr);
}
