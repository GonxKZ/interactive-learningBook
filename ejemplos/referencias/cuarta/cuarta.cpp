#include <print>

int main() {
    int* p = new int{7};
    int& nota = *p;
    delete p;
    std::println("{}", nota);
}
