#include <iostream>
#include <mutex>
#include <vector>

struct Notas {
    std::mutex cerrojo;
    std::vector<int> valores;
};

int cuantas(const Notas& notas) { return static_cast<int>(notas.valores.size()); }

int main() {
    Notas notas;
    {
        std::lock_guard dentro{notas.cerrojo};
        notas.valores.push_back(7);
    }
    std::cout << cuantas(notas) << '\n';
}
