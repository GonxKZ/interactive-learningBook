// Un sistema de trabajos con fibras, en un solo hilo del sistema.
#include <deque>
#include <functional>
#include <list>
#include <print>
#include <thread>
#include <ucontext.h>
#include <vector>

using Trabajo = std::function<void()>;

struct Fibra {
    int numero;
    ucontext_t contexto;       // sus registros, cuando no le toca
    std::vector<char> pila = std::vector<char>(64 * 1024);
    Trabajo trabajo;
};

struct Contador {
    int faltan;
    Fibra* espera = nullptr;   // la que hay que despertar al llegar a 0
};

ucontext_t planificador;
Fibra* actual;
std::list<Fibra> fibras;
std::vector<Fibra*> libres;
std::deque<Fibra*> listas;
std::deque<Trabajo> cola;

void di(const char* que, int n = -1) {
    std::print("  fibra {}: {}", actual->numero, que);
    if (n >= 0) std::print(" {}", n);
    std::println("");
}

// region: esperar
void espera_a(Contador& contador) {
    if (contador.faltan == 0) return;
    contador.espera = actual;
    swapcontext(&actual->contexto, &planificador);
}
// endregion

void termina_uno(Contador& contador) {
    if (--contador.faltan == 0 && contador.espera != nullptr)
        listas.push_back(contador.espera);
}

// La vida de una fibra: un trabajo, volver con las libres, y otra vez.
void vida() {
    for (;;) {
        actual->trabajo();
        libres.push_back(actual);
        swapcontext(&actual->contexto, &planificador);
    }
}

Fibra* una_libre() {
    if (libres.empty()) {
        int numero = static_cast<int>(fibras.size()) + 1;
        Fibra& nueva = fibras.emplace_back(numero);
        getcontext(&nueva.contexto);
        nueva.contexto.uc_stack.ss_sp = nueva.pila.data();
        nueva.contexto.uc_stack.ss_size = nueva.pila.size();
        makecontext(&nueva.contexto, vida, 0);
        return &nueva;
    }
    Fibra* fibra = libres.back();
    libres.pop_back();
    return fibra;
}

// region: planificar
void trabaja() {
    while (!listas.empty() || !cola.empty()) {
        if (!listas.empty()) {
            actual = listas.front();
            listas.pop_front();
        } else {
            actual = una_libre();
            actual->trabajo = std::move(cola.front());
            cola.pop_front();
        }
        swapcontext(&planificador, &actual->contexto);
    }
}
// endregion

// region: fotograma
void anima(int cual, Contador& contador) {
    di("mueve al personaje", cual);
    termina_uno(contador);
}

void fotograma() {
    di("empieza el fotograma");
    Contador contador{3};
    for (int i = 1; i <= 3; i++)
        cola.push_back([i, &contador] { anima(i, contador); });
    di("se queda esperando a los tres");
    espera_a(contador);
    di("dibuja, con los tres en su sitio");
}
// endregion

int main() {
    cola.push_back(fotograma);
    trabaja();
    std::println("fibras creadas: {}, hilos: 1", fibras.size());
}
