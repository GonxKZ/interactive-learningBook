#include <mutex>
#include <print>
#include <stdexcept>
#include <thread>

std::mutex cerrojo;
int cuantas = 0;

// region: dos
void apuntar(int n) {
    if (n < 0) throw std::invalid_argument{"no puede haber menos de cero"};
    cuantas += n;
}

void a_mano(int n) {
    cerrojo.lock();
    apuntar(n);
    cerrojo.unlock();
}

void con_guardian(int n) {
    std::lock_guard<std::mutex> guardian{cerrojo};
    apuntar(n);
}
// endregion

// region: otro-hilo
// Prueba a echarlo sin quedarse esperando.
void intentar() {
    if (cerrojo.try_lock()) {
        std::println("el cerrojo está libre");
        cerrojo.unlock();
    } else {
        std::println("el cerrojo sigue echado");
    }
}

void probar(void (*funcion)(int)) {
    try {
        funcion(-1);
    } catch (const std::invalid_argument& e) {
        std::println("capturada: {}", e.what());
    }
    std::thread otro{intentar};
    otro.join();
}
// endregion

int main() {
    std::println("con guardián");
    probar(con_guardian);
    std::println("a mano");
    probar(a_mano);
}
