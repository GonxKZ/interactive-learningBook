#include <print>
#include <type_traits>

template <typename T>
auto uno(T x) -> decltype(x.size()) { return x.size(); }
int uno(...) { return -1; }

template <typename T>
auto dos(T x) { return x.size(); }
int dos(...) { return -1; }

template <typename T>
int tres(T, std::enable_if_t<(sizeof(T) > 8)>* = nullptr) { return 1; }
int tres(...) { return -1; }

int main() {
#ifndef DOS
    std::println("{} {}", uno(7), tres(7));
#else
    std::println("{}", dos(7));
#endif
}
