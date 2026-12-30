// La tienda que llama a `cobrar`. Da el perfil y enseña por dónde pasa el procesador.
#include "pedidos.hpp"
#include <csignal>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <sys/ptrace.h>
#include <sys/user.h>
#include <sys/wait.h>
#include <unistd.h>

Avisos avisos;

Pedido pedido(bool falta, bool vale, bool fuera) {
    return {falta ? 9 : 3, 250, 5, vale ? 20 : 0, fuera ? 33 : espana};
}

// Cien mil pedidos. De cada cien, en `falta` no quedan bastantes, `vale` traen un vale y `fuera`
// van fuera. Las tres cuentas no van a la vez, y así salen todas las mezclas.
void entrena(int falta, int vale, int fuera) {
    long total = 0;
    for (int i = 0; i < 100'000; ++i)
        total += cobrar(pedido(i % 100 < falta, i / 7 % 100 < vale, i / 13 % 100 < fuera), avisos);
    std::printf("%ld\n", total);
}

// Cobra un pedido instrucción a instrucción y escribe las direcciones por las que pasa.
void traza(bool falta, bool vale, bool fuera) {
    const pid_t hijo = fork();
    if (hijo == 0) {
        const Pedido p = pedido(falta, vale, fuera);
        ptrace(PTRACE_TRACEME, 0, nullptr, nullptr);
        raise(SIGSTOP);
        cobrar(p, avisos);
        raise(SIGSTOP);
        _exit(0);
    }
    int como = 0;
    waitpid(hijo, &como, 0);  // el primer aviso
    for (;;) {
        ptrace(PTRACE_SINGLESTEP, hijo, nullptr, nullptr);
        waitpid(hijo, &como, 0);
        if (!WIFSTOPPED(como) || WSTOPSIG(como) != SIGTRAP) break;  // el segundo
        user_regs_struct registros{};
        ptrace(PTRACE_GETREGS, hijo, nullptr, &registros);
        std::printf("%llx ", registros.rip);
    }
    std::puts("");
    kill(hijo, SIGKILL);
    waitpid(hijo, &como, 0);
}

int main(int, char** argumentos) {
    if (std::strcmp(argumentos[1], "entrena") == 0) {
        entrena(std::atoi(argumentos[2]), std::atoi(argumentos[3]), std::atoi(argumentos[4]));
        return 0;
    }
    for (int cual = 0; cual < 8; ++cual) {
        std::fflush(stdout);  // que el hijo no se lleve nada a medio escribir
        traza(cual & 4, cual & 2, cual & 1);
    }
}
