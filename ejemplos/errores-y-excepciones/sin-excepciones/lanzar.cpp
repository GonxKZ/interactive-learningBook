#include <stdexcept>

int leer_puerto(bool falta) {
    if (falta) throw std::runtime_error("no se abre");
    return 8080;
}

int puerto() {
    try {
        return leer_puerto(true);
    } catch (const std::exception&) {
        return 80;
    }
}
