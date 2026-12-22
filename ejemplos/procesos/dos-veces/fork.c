#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    int x = 1;
    pid_t pid = fork();
    if (pid == 0) {
        x = 2;
        printf("hijo:  fork ha devuelto %d, x vale %d y está en %p\n", pid, x, (void *)&x);
    } else {
        wait(nullptr);
        printf("padre: fork ha devuelto %d, x vale %d y está en %p\n", pid, x, (void *)&x);
    }
    return 0;
}
