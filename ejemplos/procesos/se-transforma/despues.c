#include <stdio.h>
#include <unistd.h>

int main(int argc, char *argv[]) {
    printf("%d argumentos: %s y %s\n", argc, argv[0], argv[1]);
    printf("antes era el proceso %s, ahora soy el %d\n", argv[1], getpid());
    return 0;
}
