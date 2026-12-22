#include <fcntl.h>
#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    char trozo[4] = {0};
    pid_t pid = fork();
    int fd = open("letras.txt", O_RDONLY);
    if (pid == 0) {
        read(fd, trozo, 3);
        printf("hijo:  %s\n", trozo);
        return 0;
    }
    wait(nullptr);
    read(fd, trozo, 3);
    printf("padre: %s\n", trozo);
    return 0;
}
