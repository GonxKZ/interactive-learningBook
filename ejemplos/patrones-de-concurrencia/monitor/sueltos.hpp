#pragma once
#include <mutex>

// region: sueltos
// El reloj de una partida. Cada dato, con su cerrojo.
class RelojSuelto {
public:
    void pulsa() {
        {
            const std::lock_guard c{cerrojo_segundos_};
            segundos_ -= 1;
        }
        {
            const std::lock_guard c{cerrojo_jugadas_};
            jugadas_ += 1;
        }
    }
    int segundos() {
        const std::lock_guard c{cerrojo_segundos_};
        return segundos_;
    }
    int jugadas() {
        const std::lock_guard c{cerrojo_jugadas_};
        return jugadas_;
    }

private:
    std::mutex cerrojo_segundos_, cerrojo_jugadas_;
    int segundos_ = 0, jugadas_ = 0;
};
// endregion
