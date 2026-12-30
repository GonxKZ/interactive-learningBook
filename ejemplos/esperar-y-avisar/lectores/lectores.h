#pragma once
#include <condition_variable>
#include <mutex>

// region: lectores
class Lectores { // muchos leen a la vez, o uno escribe
    std::mutex cerrojo;
    std::condition_variable cambio;
    int leen = 0;
    bool escriben = false;

public:
    void lock_shared() {
        std::unique_lock cogido{cerrojo};
        while (escriben) cambio.wait(cogido);
        leen++;
    }
    void unlock_shared() {
        std::unique_lock cogido{cerrojo};
        if (--leen == 0) cambio.notify_all();
    }
    void lock() {
        std::unique_lock cogido{cerrojo};
        while (escriben || leen > 0) cambio.wait(cogido);
        escriben = true;
    }
    void unlock() {
        std::unique_lock cogido{cerrojo};
        escriben = false;
        cambio.notify_all();
    }
};
// endregion

// region: escritor-antes
class EscritorAntes { // si hay un escritor esperando, no entra nadie más
    std::mutex cerrojo;
    std::condition_variable cambio;
    int leen = 0, quieren = 0;
    bool escriben = false;

public:
    void lock_shared() {
        std::unique_lock cogido{cerrojo};
        while (escriben || quieren > 0) cambio.wait(cogido);
        leen++;
    }
    void lock() {
        std::unique_lock cogido{cerrojo};
        quieren++;
        while (escriben || leen > 0) cambio.wait(cogido);
        quieren--;
        escriben = true;
    }
    // endregion
    void unlock_shared() {
        std::unique_lock cogido{cerrojo};
        if (--leen == 0) cambio.notify_all();
    }
    void unlock() {
        std::unique_lock cogido{cerrojo};
        escriben = false;
        cambio.notify_all();
    }
};
