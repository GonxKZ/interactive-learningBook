#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    int t[2];
    pipe(t);

    if (fork() == 0) {          // printf 'uno\ndos\n'
        dup2(t[1], 1);
        close(t[0]);
        close(t[1]);
        execlp("printf", "printf", "uno\ndos\n", nullptr);
        _exit(127);
    }
    if (fork() == 0) {          // wc -l
        dup2(t[0], 0);
        close(t[0]);
        close(t[1]);
        execlp("wc", "wc", "-l", nullptr);
        _exit(127);
    }
    close(t[0]);
    close(t[1]);
    wait(nullptr);
    wait(nullptr);
    return 0;
}
