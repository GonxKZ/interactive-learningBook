// Cerrojos con el mismo aspecto: lock para cogerlo, unlock para
// soltarlo. Cada uno apunta los intentos que hace.
#pragma once
#include <atomic>
#include <climits>
#include <immintrin.h>
#include <linux/futex.h>
#include <mutex>
#include <sched.h>
#include <sys/syscall.h>
#include <unistd.h>
using enum std::memory_order;

// Lo que lleva hecho este hilo: operaciones que leen y escriben de una
// vez la variable compartida, y llamadas al núcleo.
inline thread_local long cambios = 0, llamadas = 0;

// region: intercambio
struct alignas(64) Intercambio {
    std::atomic<bool> ocupado = false;

    void lock() {
        while (cambios++, ocupado.exchange(true, acquire)) {}
    }
    void unlock() { ocupado.store(false, release); }
};
// endregion

// region: leer-antes
struct alignas(64) LeerAntes {
    std::atomic<bool> ocupado = false;

    void lock() {
        while (cambios++, ocupado.exchange(true, acquire))
            while (ocupado.load(relaxed)) _mm_pause();
    }
    void unlock() { ocupado.store(false, release); }
};
// endregion

// region: retroceso
struct alignas(64) Retroceso {
    std::atomic<bool> ocupado = false;

    void lock() {
        int pausas = 1;
        while (cambios++, ocupado.exchange(true, acquire)) {
            for (int i = 0; i < pausas; i++) _mm_pause();
            if (pausas < 1024) pausas *= 2;
        }
    }
    void unlock() { ocupado.store(false, release); }
};
// endregion

// region: cede
struct alignas(64) Cede {
    std::atomic<bool> ocupado = false;

    void lock() {
        while (cambios++, ocupado.exchange(true, acquire)) sched_yield();
    }
    void unlock() { ocupado.store(false, release); }
};
// endregion

// region: tiquetes
struct Tiquetes {
    alignas(64) std::atomic<unsigned> siguiente = 0;
    alignas(64) std::atomic<unsigned> toca = 0;

    void lock() {
        const unsigned mio = siguiente.fetch_add(1, relaxed);
        cambios++;
        while (toca.load(acquire) != mio) _mm_pause();
    }
    void unlock() {
        toca.store(toca.load(relaxed) + 1, release);
    }
};
// endregion

// region: mcs
struct alignas(64) Nodo {
    std::atomic<Nodo*> detras;
    std::atomic<bool> espera;
};

struct alignas(64) Mcs {
    std::atomic<Nodo*> ultimo = nullptr;
    static inline thread_local Nodo mio;

    void lock() {
        mio.detras.store(nullptr, relaxed);
        mio.espera.store(true, relaxed);
        Nodo* delante = ultimo.exchange(&mio, acq_rel);
        cambios++;
        if (delante == nullptr) return; // no había nadie
        delante->detras.store(&mio, release);
        while (mio.espera.load(acquire)) _mm_pause();
    }

    void unlock() {
        Nodo* sigue = mio.detras.load(acquire);
        if (sigue == nullptr) {
            Nodo* yo = &mio;
            cambios++;
            if (ultimo.compare_exchange_strong(yo, nullptr, acq_rel))
                return; // era el último de la cola
            // Alguien ha llegado y todavía no ha dicho quién es.
            while (!(sigue = mio.detras.load(acquire))) _mm_pause();
        }
        sigue->espera.store(false, release);
    }
};
// endregion

// region: futex
inline void duerme(std::atomic<int>& palabra, int esperado) {
    llamadas++;
    syscall(SYS_futex, &palabra, FUTEX_WAIT_PRIVATE, esperado, nullptr);
}
inline void despierta(std::atomic<int>& palabra, int cuantos) {
    llamadas++;
    syscall(SYS_futex, &palabra, FUTEX_WAKE_PRIVATE, cuantos);
}
// endregion

// region: duerme
struct alignas(64) Duerme {
    std::atomic<int> valor = 0; // 0 libre, 1 cogido, 2 y alguien espera

    void lock() {
        int visto = 0;
        cambios++;
        if (valor.compare_exchange_strong(visto, 1, acquire)) return;
        if (visto != 2) cambios++, visto = valor.exchange(2, acquire);
        while (visto != 0) {
            duerme(valor, 2);
            cambios++, visto = valor.exchange(2, acquire);
        }
    }
    void unlock() {
        cambios++;
        if (valor.exchange(0, release) == 2) despierta(valor, 1);
    }
};
// endregion

// region: dos-fases
struct DosFases : Duerme {
    void lock() {
        for (int i = 0; i < 100; i++) { // primero gira un poco
            int visto = valor.load(relaxed);
            if (visto == 2) break; // ya hay alguien dormido
            cambios += visto == 0;
            if (visto == 0 &&
                valor.compare_exchange_weak(visto, 1, acquire)) return;
            _mm_pause();
        }
        while (cambios++, valor.exchange(2, acquire) != 0)
            duerme(valor, 2);
    }
};
// endregion
