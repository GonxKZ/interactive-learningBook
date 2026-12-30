// Cuatro hilos que se reparten diez mil tareas.
#include <algorithm>
#include <array>
#include <atomic>
#include <print>
#include <thread>
#include <vector>

constexpr int tareas = 10'000, hilos = 4;
std::array<std::atomic<int>, tareas> veces;
std::atomic<int> siguiente;

// Un trabajo que dura algo, y que apunta que se ha hecho.
void haz(int tarea) {
    [[maybe_unused]] volatile int gastado = 0;
    for (int i = 0; i < 2000; i++) gastado = i;
    veces[tarea]++;
}

// region: pedir
int pide_bien() { return siguiente.fetch_add(1); }

int pide_mal() {
    int tarea = siguiente.load();
    siguiente.store(tarea + 1);
    return tarea;
}
// endregion

// region: grupo
void obrero(int (*pide)()) {
    for (int t = pide(); t < tareas; t = pide()) haz(t);
}

void reparte(const char* como, int (*pide)()) {
    for (auto& v : veces) v = 0;
    siguiente = 0;
    {
        std::vector<std::jthread> grupo;
        for (int i = 0; i < hilos; i++) grupo.emplace_back(obrero, pide);
    }
    // endregion
    auto una = std::ranges::count_if(veces, [](int v) { return v == 1; });
    auto cero = std::ranges::count_if(veces, [](int v) { return v == 0; });
    std::println("{}: una vez {}, ninguna {}, repetidas {}",
                 como, una, cero, tareas - una - cero);
}

int main() {
    reparte("con fetch_add      ", pide_bien);
    reparte("con load y store   ", pide_mal);
}
