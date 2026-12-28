#include <print>
#include <vector>

int main() {
    std::vector<bool> luces{true, false, true};
#ifdef UNA
    for (auto& luz : luces) luz = false;
#endif
    for (auto&& luz : luces) luz = !luz;
    std::println("{}", luces);
}
