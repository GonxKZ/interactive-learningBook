#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    char linea[256];
    while (fgets(linea, sizeof linea, stdin) != nullptr) {
        char *args[32], *salida = nullptr;
        int n = 0;
        for (char *t = strtok(linea, " \n"); t != nullptr && n < 31; t = strtok(nullptr, " \n")) {
            if (strcmp(t, ">") == 0) salida = strtok(nullptr, " \n");
            else args[n++] = t;
        }
        args[n] = nullptr;
        if (n == 0) continue;

        pid_t pid = fork();
        if (pid == 0) {
            if (salida != nullptr) {
                int fd = open(salida, O_WRONLY | O_CREAT | O_TRUNC, 0644);
                if (fd == -1) { perror(salida); _exit(1); }
                dup2(fd, 1);
                close(fd);
            }
            execvp(args[0], args);
            perror(args[0]);
            _exit(127);
        }
        int estado;
        waitpid(pid, &estado, 0);
        if (WIFSIGNALED(estado)) fprintf(stderr, "murió por la señal %d\n", WTERMSIG(estado));
    }
    return 0;
}
