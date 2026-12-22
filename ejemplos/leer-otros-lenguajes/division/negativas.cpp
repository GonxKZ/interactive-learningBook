#include <print>
#include <vector>

int main() {
    // region: division
    std::vector<int> valores{0, -3, -6, -9};
    int suma = -18;
    double media = suma / valores.size();
    // endregion
    std::println("media {}", media);
}
