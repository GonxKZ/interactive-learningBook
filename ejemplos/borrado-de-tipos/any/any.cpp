#include <any>
#include <print>
#include <string>

int main() {
    std::any caja = 7;
    std::println("{}", std::any_cast<int>(caja) + 1);
    caja = std::string("siete");
    std::println("{}", std::any_cast<std::string&>(caja).size());
    std::println("{}", std::any_cast<int>(&caja) == nullptr);
    try {
        std::any_cast<int>(caja);
    } catch (std::bad_any_cast const& e) {
        std::println("{}", e.what());
    }
    std::println("{} bytes", sizeof caja);
}
