#pragma once
#include <sys/epoll.h>

#include <memory>
#include <unordered_map>

#include "club.hpp"

// region: reactor
class Manejador {
public:
    virtual ~Manejador() = default;
    virtual bool listo() = 0;  // le toca; si da falso, se le quita
};

class Reactor {
public:
    void apunta(int fd, std::unique_ptr<Manejador> quien,
                std::uint32_t que = EPOLLIN) {
        epoll_event e{.events = que, .data = {.ptr = quien.get()}};
        epoll_ctl(epoll_, EPOLL_CTL_ADD, fd, &e);
        tabla_[quien.get()] = std::move(quien);
    }
    void olvida(int fd) { epoll_ctl(epoll_, EPOLL_CTL_DEL, fd, nullptr); }
    void gira() {
        epoll_event listos[64];
        for (;;) {
            const int n = epoll_wait(epoll_, listos, 64, -1);
            for (int i = 0; i < n; ++i) {
                auto* quien = static_cast<Manejador*>(listos[i].data.ptr);
                if (!quien->listo()) tabla_.erase(quien);
            }
        }
    }

private:
    int epoll_ = epoll_create1(0);
    std::unordered_map<Manejador*, std::unique_ptr<Manejador>> tabla_;
};
// endregion
