#include <print>

int siguiente() {
    static int n = 0;
    return ++n;
}

int turno(int n = siguiente()) { return n; }

int main() {
    std::println("{}", turno());
    std::println("{}", turno(9));
    std::println("{}", turno());
}
