#pragma once
#include <csignal>
#include <cstdio>
#include <dlfcn.h>
#include <execinfo.h>
#include <map>
#include <string>
#include <sys/time.h>
#include <ucontext.h>

// region: apuntar
struct Muestra {
    void* direcciones[32];
    int cuantas;
};
Muestra muestras[20'000];
volatile int tomadas = 0;
int primera = 2;  // las dos de encima son de la propia señal

void apuntar(int, siginfo_t*, void*) {
    if (tomadas == 20'000) return;
    Muestra& esta = muestras[tomadas];
    esta.cuantas = backtrace(esta.direcciones, 32);
    tomadas = tomadas + 1;
}
// endregion

// region: marcos
char* techo;  // hasta dónde llega la pila

void apuntar_con_marcos(int, siginfo_t*, void* contexto) {
    if (tomadas == 20'000) return;
    auto& reg = static_cast<ucontext_t*>(contexto)->uc_mcontext.gregs;
    Muestra& esta = muestras[tomadas];
    esta.direcciones[0] = reinterpret_cast<void*>(reg[REG_RIP]);
    esta.cuantas = 1;
    auto* pila = reinterpret_cast<char*>(reg[REG_RSP]);
    auto* marco = reinterpret_cast<char*>(reg[REG_RBP]);
    while (esta.cuantas < 32 && marco >= pila && marco < techo) {
        auto* guardado = reinterpret_cast<void**>(marco);
        esta.direcciones[esta.cuantas++] = guardado[1];
        marco = static_cast<char*>(guardado[0]);
    }
    tomadas = tomadas + 1;
}
// endregion

// region: empezar
void empezar(int reloj, int aviso, bool marcos = false) {
    void* nada[1];
    backtrace(nada, 1);  // la primera vez carga una biblioteca
    techo = static_cast<char*>(__builtin_frame_address(0)) + 512;
    struct sigaction accion = {};
    accion.sa_sigaction = marcos ? apuntar_con_marcos : apuntar;
    accion.sa_flags = SA_SIGINFO | SA_RESTART;
    sigaction(aviso, &accion, nullptr);
    if (marcos) primera = 0;
    itimerval cada = {{0, 50'000}, {0, 50'000}};  // 50 milisegundos
    setitimer(reloj, &cada, nullptr);
}
// endregion

// region: plegar
void plegar() {
    itimerval nunca = {};
    setitimer(ITIMER_PROF, &nunca, nullptr);
    setitimer(ITIMER_REAL, &nunca, nullptr);
    std::map<std::string, int> veces;
    for (int i = 0; i < tomadas; i++) {
        std::string pila;
        for (int j = primera; j < muestras[i].cuantas; j++) {
            Dl_info quien = {};
            auto* donde = static_cast<char*>(muestras[i].direcciones[j]);
            dladdr(donde - (j > primera), &quien);
            if (!quien.dli_sname) continue;
            std::string nombre = quien.dli_sname;
            pila = pila.empty() ? nombre : nombre + ";" + pila;
            if (nombre == "main") break;
        }
        veces[pila]++;
    }
    for (auto& [pila, cuantas] : veces)
        if (cuantas * 200 >= tomadas)  // las de menos de un 0,5 %, fuera
            std::printf("%s %d\n", pila.c_str(), cuantas);
}
// endregion
