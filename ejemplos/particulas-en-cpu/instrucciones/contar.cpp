// Ejecuta un programa instrucción a instrucción y cuenta las que hace entre sus dos avisos.
#include <csignal>
#include <cstdio>
#include <sys/ptrace.h>
#include <sys/wait.h>
#include <unistd.h>

int main(int, char** argv) {
    const pid_t hijo = fork();
    if (hijo == 0) {
        ptrace(PTRACE_TRACEME, 0, nullptr, nullptr);
        execv(argv[1], argv + 1);
        _exit(127);
    }
    long cuantas = 0;
    bool entre_avisos = false;
    int como;
    waitpid(hijo, &como, 0);  // se para solo al empezar
    ptrace(PTRACE_CONT, hijo, nullptr, nullptr);
    while (waitpid(hijo, &como, 0) > 0 && WIFSTOPPED(como)) {
        if (WSTOPSIG(como) == SIGUSR1) entre_avisos = true;
        else if (WSTOPSIG(como) == SIGUSR2) entre_avisos = false;
        else cuantas += entre_avisos;
        ptrace(entre_avisos ? PTRACE_SINGLESTEP : PTRACE_CONT, hijo, nullptr, nullptr);
    }
    std::printf("%s  %4ld instrucciones por partícula y paso\n", argv[1] + 2, cuantas / 1024);
}
