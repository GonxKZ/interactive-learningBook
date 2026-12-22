#include <print>
#include <vector>

namespace sim {

double media(const std::vector<int>& valores) {
    int suma = 0;
    for (int valor : valores) {
        suma += valor;
    }
    return static_cast<double>(suma) / valores.size();
}

}

int main() {
    std::vector<int> recorrido{0, 3, 6, 9};
    auto informar = [](int cuantos, double m) {
        std::println("{} posiciones, media {}", cuantos, m);
    };
    informar(4, sim::media(recorrido));
}
