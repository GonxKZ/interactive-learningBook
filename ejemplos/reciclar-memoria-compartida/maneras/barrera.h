#pragma once
#include <atomic>
#include <linux/membarrier.h>
#include <sys/syscall.h>
#include <unistd.h>

// region: barreras
// Quien anuncia espera a que su escritura haya salido.
struct Propia {
    static void anuncia() {
        std::atomic_thread_fence(std::memory_order::seq_cst);
    }
    static void revisa() {
        std::atomic_thread_fence(std::memory_order::seq_cst);
    }
};

// Quien anuncia no espera. Quien va a mirar los anuncios le pide al
// sistema que haga esperar a todos los hilos del programa a la vez.
struct Ajena {
    static void anuncia() {
        std::atomic_signal_fence(std::memory_order::seq_cst);
    }
    static void revisa() {
        syscall(SYS_membarrier, MEMBARRIER_CMD_PRIVATE_EXPEDITED, 0, 0);
    }
};
// endregion

inline const long apuntado = syscall(
    SYS_membarrier, MEMBARRIER_CMD_REGISTER_PRIVATE_EXPEDITED, 0, 0);
