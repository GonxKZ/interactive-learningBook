#include <cstdio>

int main() {
    auto suma_hasta = [](this auto self, int n) -> int {
        return n == 0 ? 0 : n + self(n - 1);
    };
    std::printf("%d\n", suma_hasta(4));
}
