#include <print>

int main() {
    int v[]{7, 7, 7};
    int i = 0;
    v[i] = i++;
    std::println("{} {}", v, i);
}
