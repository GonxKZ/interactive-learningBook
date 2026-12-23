// Ocho hilos leen sin parar y otro quiere escribir. Se cuentan las
// lecturas que empiezan desde que lo pide hasta que lo dejan entrar.
#include "lectores.h"
#include <atomic>
#include <chrono>
#include <immintrin.h>
#include <print>
#include <shared_mutex>
#include <thread>
#include <vector>
using namespace std::chrono_literals;

template <class Cerrojo>
void prueba(const char* nombre) {
    Cerrojo cerrojo;
    std::atomic<long> lecturas = 0;
    std::atomic<bool> fin = false, dentro = false;
    std::vector<std::jthread> hilos;
    for (int i = 0; i < 8; i++) hilos.emplace_back([&] {
        while (!fin) {
            cerrojo.lock_shared();
            lecturas++;
            for (int k = 0; k < 200; k++) _mm_pause(); // lee
            cerrojo.unlock_shared();
        }
    });
    std::this_thread::sleep_for(50ms);
    long coladas = 0;
    std::jthread escritor{[&] {
        long antes = lecturas;
        cerrojo.lock();
        coladas = lecturas - antes;
        dentro = true;
        cerrojo.unlock();
    }};
    for (int i = 0; i < 1000 && !dentro; i++)
        std::this_thread::sleep_for(1ms);
    bool entro = dentro;
    fin = true;
    escritor.join();
    if (entro) std::println("{:22}{:9} lecturas", nombre, coladas);
    else std::println("{:22} en un segundo no ha entrado", nombre);
}

int main() {
    prueba<Lectores>("el primero");
    prueba<EscritorAntes>("el escritor, antes");
    prueba<std::shared_mutex>("std::shared_mutex");
}
