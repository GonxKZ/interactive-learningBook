// Dos hilos suman sobre la misma variable sin ponerse de acuerdo.
#include <iostream>
#include <thread>

int total = 0;

void sumar() {
    for (int i = 0; i < 100'000; ++i) {
        // Leer, sumar uno y escribir son tres pasos: el otro hilo puede colarse entre ellos.
        total = total + 1;
    }
}

int main() {
    std::thread uno(sumar);
    std::thread otro(sumar);
    uno.join();
    otro.join();
    std::cout << "total: " << total << '\n';
}
