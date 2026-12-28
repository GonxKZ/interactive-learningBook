#include <print>
#include <vector>

template <typename T>
void medir(T const&, typename T::value_type const* = nullptr) { std::println("algo con value_type"); }

void medir(...) { std::println("otra cosa"); }

template <typename T>
struct Envoltorio {
    static_assert(sizeof(T) >= 8, "solo tipos grandes");
    using tipo = T;
};

template <typename T>
typename Envoltorio<T>::tipo envolver(T x) { return x; }

int envolver(...) { return 0; }

int main() {
    medir(std::vector{7, 9});
    medir(7);
#ifdef DURO
    envolver(7);
#endif
}
