// Lo que tienen en común los servidores en los que cada hilo espera a la red
// y contesta él mismo.
#pragma once
#include <sys/epoll.h>

#include <thread>

#include "club.hpp"

struct Jugador {
    int fd;
    Partida partida;
};
inline const int epoll_fd = epoll_create1(0);
inline std::atomic<int> dentro = 0;
inline int puerta = -1;
inline const char* como_se_llama = "";

inline void vigila(Jugador* j, int fd, int como) {
    epoll_event e{.events = EPOLLIN | EPOLLONESHOT, .data = {.ptr = j}};
    epoll_ctl(epoll_fd, como, fd, &e);
}

inline void atiende(Jugador* j) {
    if (j == nullptr) {
        ++dentro;
        const int fd = accept(puerta, nullptr, nullptr);
        vigila(new Jugador{fd, {}}, fd, EPOLL_CTL_ADD);
        return vigila(nullptr, puerta, EPOLL_CTL_MOD);
    }
    char trozo[TROZO];
    const ssize_t n = read(j->fd, trozo, sizeof trozo);
    if (n <= 0) {
        close(j->fd);
        delete j;
        if (--dentro == 0) cierra(como_se_llama);
        return;
    }
    std::string respuesta;
    j->partida.atiende({trozo, std::size_t(n)}, respuesta);
    write(j->fd, respuesta.data(), respuesta.size());
    vigila(j, j->fd, EPOLL_CTL_MOD);
}

inline void cuatro_hilos(const char* nombre, void (*que)()) {
    como_se_llama = nombre;
    puerta = abre_la_puerta();
    vigila(nullptr, puerta, EPOLL_CTL_ADD);
    std::jthread hilos[4];
    for (std::jthread& h : hilos) h = std::jthread{que};
}
