#pragma once
#include <sys/wait.h>
#include <unistd.h>

struct Caso {
    const char* nombre;
    void (*hacer)();
};

/** Cada caso corre en un proceso suyo, y así el que se para no se lleva a los demás. */
inline void probar(const Caso* casos, std::size_t cuantos) {
    std::size_t parados = 0;
    for (std::size_t i = 0; i < cuantos; ++i) {
        std::fflush(stdout);
        const int hijo = fork();
        if (hijo == 0) {
            std::fclose(stderr);
            casos[i].hacer();
            _exit(0);
        }
        int estado = 0;
        waitpid(hijo, &estado, 0);
        const bool parado = WIFSIGNALED(estado) && WTERMSIG(estado) == SIGABRT;
        parados += parado;
        std::printf("%s\t%s\n", casos[i].nombre, parado ? "se para" : estado == 0 ? "sigue" : "muere de otra cosa");
    }
    std::printf("se paran %zu de %zu\n", parados, cuantos);
}
