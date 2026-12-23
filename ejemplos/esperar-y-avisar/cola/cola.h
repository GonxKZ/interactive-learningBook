#pragma once
#include <array>
#include <condition_variable>
#include <mutex>
#include <optional>

// region: datos
// Una cola con sitio para `N`. La usan todos los hilos que quieran.
template <class T, int N>
class Cola {
    std::mutex cerrojo;
    std::condition_variable hay_hueco, hay_algo;
    std::array<T, N> sitios;
    int primero = 0, dentro = 0;
    bool cerrada = false;
// endregion

public:
    // region: mete
    void mete(T nuevo) {
        std::unique_lock cogido{cerrojo};
        while (dentro == N) hay_hueco.wait(cogido);
        sitios[(primero + dentro) % N] = nuevo;
        dentro++;
        hay_algo.notify_one();
    }
    // endregion

    // region: saca
    std::optional<T> saca() { // vacío si ya no va a venir nada más
        std::unique_lock cogido{cerrojo};
        while (dentro == 0 && !cerrada) hay_algo.wait(cogido);
        if (dentro == 0) return {};
        T viejo = sitios[primero];
        primero = (primero + 1) % N;
        dentro--;
        hay_hueco.notify_one();
        return viejo;
    }
    void cierra() {
        std::unique_lock cogido{cerrojo};
        cerrada = true;
        hay_algo.notify_all(); // a todos los que esperan
    }
    // endregion
};
