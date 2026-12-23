#include <algorithm>
#include <print>
#include <vector>

// region: copia
int main() {
    std::vector<int> una{1, 2, 1, 3, 1, 4};
    std::vector<int> otra = una;

    una.erase(std::remove(una.begin(), una.end(), una[0]), una.end());
    otra.erase(std::remove(otra.begin(), otra.end(), auto(otra[0])), otra.end());

    std::println("con una[0]        {}", una);
    std::println("con auto(otra[0]) {}", otra);
}
// endregion
