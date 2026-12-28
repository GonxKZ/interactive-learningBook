#include <print>

struct Termometro {
    int campo = 20;
};

template <typename T>
bool pasa(T const& cosa) { return cosa.campo<0>(1); }

int main() { std::println("{}", pasa(Termometro{})); }
