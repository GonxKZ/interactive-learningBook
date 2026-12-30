#include <atomic>
#include <immintrin.h>

std::atomic<bool> ocupado;

void coge() {
    while (ocupado.exchange(true, std::memory_order_acquire)) {}
}

void coge_leyendo() {
    while (ocupado.exchange(true, std::memory_order_acquire))
        while (ocupado.load(std::memory_order_relaxed)) _mm_pause();
}

void suelta() { ocupado.store(false, std::memory_order_release); }
