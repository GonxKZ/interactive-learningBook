#include "guardar.hpp"
#include <pthread.h>
#include <chrono>

std::jthread guardar(const Mundo& mundo) {
    return std::jthread([copia = mundo.p](std::stop_token parar) {
        pthread_setname_np(pthread_self(), "guardar");
        while (!parar.stop_requested()) std::this_thread::sleep_for(std::chrono::milliseconds(5));
    });
}
