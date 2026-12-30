#include <print>
#include <type_traits>

template <typename T>
void bajar(T, int nivel = 0) {
    std::println("nivel {}", nivel);
    if constexpr (!std::is_same_v<T, int***>) {
        T* mas = nullptr;
        bajar(mas, nivel + 1);
    }
}

int main() { bajar(7); }
