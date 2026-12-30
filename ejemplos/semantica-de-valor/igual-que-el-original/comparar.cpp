#include <cmath>
#include <print>
#include <string>
#include <string_view>
#include <vector>

// region: comparar
template <class T>
void copiar_y_comparar(const char* que, const T& a) {
    T b = a;
    std::println("{:32}{}", que, b == a ? "iguales" : "distintos");
}
// endregion

int main() {
    copiar_y_comparar("un int", 7);
    copiar_y_comparar("un texto", std::string{"hola"});
    copiar_y_comparar("un vector de tres double", std::vector{1.5, 2.5, 3.5});
    copiar_y_comparar("un double", 0.1);
    copiar_y_comparar("la raíz cuadrada de -1", std::sqrt(-1.0));
    copiar_y_comparar("un vector con esa raíz dentro", std::vector{1.5, std::sqrt(-1.0)});

    // region: sitio
    std::vector<int> a;
    for (int i = 0; i < 5; ++i) a.push_back(i);
    std::vector<int> b = a;
    std::println("a == b: {}, con sitio para {} y para {}", a == b, a.capacity(), b.capacity());
    // endregion
}
