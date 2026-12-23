#include <print>
#include <string>

int main() {
    std::string s = "but I have heard it works even if"
                    " you don't believe in it";
    auto even = s.find("even");
    auto dont = s.find(" don't");
    s.replace(0, 4, "").replace(even, 4, "only").replace(dont, 6, "");
    std::println("{}", s);
}
