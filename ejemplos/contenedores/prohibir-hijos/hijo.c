#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    pid_t hijo = fork();
    if (hijo == 0) _exit(0);
    if (hijo < 0) perror("fork");
    else puts("tengo un hijo");
    wait(nullptr);
}
