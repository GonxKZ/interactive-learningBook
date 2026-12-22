#include <fcntl.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    if (fork() == 0) {
        close(1);
        open("lista.txt", O_WRONLY | O_CREAT | O_TRUNC, 0644);
        char *args[] = {"echo", "hola", nullptr};
        execvp(args[0], args);
        return 127;
    }
    wait(nullptr);
    return 0;
}
