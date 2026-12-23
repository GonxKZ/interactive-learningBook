// Cuatro maneras de esperar a que otro hilo diga «ya». Se cuenta el
// tiempo de procesador que gasta quien espera y las veces que se duerme.
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <ctime>
#include <immintrin.h>
#include <mutex>
#include <print>
#include <semaphore>
#include <sys/resource.h>
#include <thread>

// region: girar
struct Girar {
    std::atomic<bool> ya = false;
    void avisa() { ya.store(true, std::memory_order_release); }
    void espera() {
        while (!ya.load(std::memory_order_acquire)) _mm_pause();
        ya.store(false, std::memory_order_relaxed);
    }
};
// endregion

// region: condicion
struct Condicion {
    std::mutex m;
    std::condition_variable c;
    bool ya = false;
    void avisa() {
        std::scoped_lock cogido{m};
        ya = true;
        c.notify_one();
    }
    void espera() {
        std::unique_lock cogido{m};
        while (!ya) c.wait(cogido);
        ya = false;
    }
};
// endregion

// region: semaforo
struct Semaforo {
    std::binary_semaphore s{0};
    void avisa() { s.release(); }
    void espera() { s.acquire(); }
};
// endregion

// region: atomico
struct Atomico {
    std::atomic<bool> ya = false;
    void avisa() {
        ya.store(true, std::memory_order_release);
        ya.notify_one();
    }
    void espera() {
        ya.wait(false, std::memory_order_acquire);
        ya.store(false, std::memory_order_relaxed);
    }
};
// endregion

double procesador() { // milisegundos que ha gastado este hilo
    timespec t;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}
long siestas() { // veces que este hilo ha dejado el procesador
    rusage uso;
    getrusage(RUSAGE_THREAD, &uso);
    return uso.ru_nvcsw;
}

template <class Aviso>
void una_larga(const char* nombre) {
    Aviso aviso;
    std::jthread otro{[&] {
        std::this_thread::sleep_for(std::chrono::seconds(1));
        aviso.avisa();
    }};
    double antes = procesador();
    long dormidas = siestas();
    aviso.espera();
    std::println("{:16}{:9.1f} ms{:9}", nombre, procesador() - antes,
                 siestas() - dormidas);
}

template <class Aviso>
void ida_y_vuelta(const char* nombre) {
    constexpr int veces = 100'000;
    Aviso ida, vuelta;
    std::atomic<long> dormidas = 0;
    std::jthread otro{[&] {
        long antes = siestas();
        for (int i = 0; i < veces; i++) ida.espera(), vuelta.avisa();
        dormidas += siestas() - antes;
    }};
    long antes = siestas();
    for (int i = 0; i < veces; i++) ida.avisa(), vuelta.espera();
    dormidas += siestas() - antes;
    otro.join();
    std::println("{:16}{:9.2f}", nombre, 1.0 * dormidas / veces);
}

int main(int cuantos, char**) {
    if (cuantos == 1) {
        std::println("{:16}{:>12}{:>9}", "", "procesador", "siestas");
        una_larga<Girar>("girar");
        una_larga<Atomico>("atómico");
        una_larga<Semaforo>("semáforo");
        una_larga<Condicion>("condición");
    } else {
        std::println("{:16}{:>9}", "", "siestas");
        ida_y_vuelta<Girar>("girar");
        ida_y_vuelta<Atomico>("atómico");
        ida_y_vuelta<Semaforo>("semáforo");
        ida_y_vuelta<Condicion>("condición");
    }
}
