#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    printf("hola\n");
    fflush(stdout);
    fork();
    wait(nullptr);
    return 0;
}
