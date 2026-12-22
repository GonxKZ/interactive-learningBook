#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    printf("a");
    fork();
    printf("b\n");
    fork();
    printf("c\n");
    while (wait(nullptr) != -1);
    return 0;
}
