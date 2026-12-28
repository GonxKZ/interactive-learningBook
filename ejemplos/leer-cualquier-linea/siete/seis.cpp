#include <print>

template <class T>
    requires requires(T x) { x.size(); }
void medir(T const& x) { std::println("6. {}", x.size()); }

struct Cola {
    int cuantos = 3;
    int size() { return cuantos; }
};

int main() { medir(Cola{}); }
