#pragma once
#include <algorithm>
#include <atomic>
#include <csignal>
#include <cstdio>
#include <ctime>
#include <dlfcn.h>
#include <execinfo.h>
#include <map>
#include <string>
#include <unistd.h>

// El manual lo llama así, y las cabeceras de glibc todavía no.
#ifndef sigev_notify_thread_id
#define sigev_notify_thread_id _sigev_un._tid
#endif

// region: apuntar
struct Muestra {
    void* direcciones[32];
    int cuantas;
};
Muestra muestras[20'000];
std::atomic<int> tomadas = 0;

void apuntar(int) {
    int mia = tomadas.fetch_add(1);  // esta fila ya no es de nadie más
    if (mia >= 20'000) return;
    muestras[mia].cuantas = backtrace(muestras[mia].direcciones, 32);
}
// endregion

// Una vez, antes de que empiecen los hilos.
void preparar_la_senal() {
    void* nada[1];
    backtrace(nada, 1);  // la primera vez carga una biblioteca
    struct sigaction accion = {};
    accion.sa_handler = apuntar;
    accion.sa_flags = SA_RESTART;
    sigaction(SIGPROF, &accion, nullptr);
}

// region: temporizador
// La llama cada hilo al empezar.
void perfilar_este_hilo() {
    sigevent aviso = {};
    aviso.sigev_signo = SIGPROF;
    aviso.sigev_notify = SIGEV_THREAD_ID;  // para un hilo concreto,
    aviso.sigev_notify_thread_id = gettid();  // que es este
    timer_t mio;
    timer_create(CLOCK_THREAD_CPUTIME_ID, &aviso, &mio);
    itimerspec cada = {{0, 1'000'000}, {0, 1'000'000}};  // un milisegundo
    timer_settime(mio, 0, &cada, nullptr);
}
// endregion

// Cuando ya han acabado los hilos.
void plegar() {
    std::map<std::string, int> veces;
    int cuantas = std::min(tomadas.load(), 20'000);
    for (int i = 0; i < cuantas; i++) {
        std::string pila;
        // Las dos primeras direcciones son de la propia señal.
        for (int j = 2; j < muestras[i].cuantas; j++) {
            Dl_info quien = {};
            auto* donde = static_cast<char*>(muestras[i].direcciones[j]);
            dladdr(donde - (j > 2), &quien);
            if (!quien.dli_sname) continue;
            std::string nombre = quien.dli_sname;
            pila = pila.empty() ? nombre : nombre + ";" + pila;
            if (nombre.starts_with("hilo")) break;
        }
        veces[pila]++;
    }
    for (auto& [pila, suyas] : veces)
        if (suyas * 200 >= cuantas)  // las de menos de un 0,5 %, fuera
            std::printf("%s %d\n", pila.c_str(), suyas);
}
