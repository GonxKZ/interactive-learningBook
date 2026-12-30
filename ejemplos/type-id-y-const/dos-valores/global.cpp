#include <print>

const int limite = 10;

int main() {
    int* p = const_cast<int*>(&limite);
    *p = 99;
    std::println("{} {}", limite, *p);
}
