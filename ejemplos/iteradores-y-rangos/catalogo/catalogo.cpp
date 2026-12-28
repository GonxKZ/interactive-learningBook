#include <print>
#include <ranges>
#include <string>
#include <string_view>
#include <vector>

int main() {
    using namespace std::views;
    std::vector v{1, 2, 3, 4, 5, 6, 7};
    std::vector<std::string> w{"uno", "dos", "tres"};
    std::vector<std::vector<int>> vv{{1, 2}, {}, {3}};
    std::string_view s = "a-b-c";

    std::println("iota       {}", iota(3, 8));
    std::println("take       {}", v | take(2));
    std::println("drop       {}", v | drop(5));
    auto pocos = [](int n) { return n < 4; };
    std::println("take_while {}", v | take_while(pocos));
    std::println("reverse    {}", v | reverse);
    std::println("split      {}", s | split('-'));
    std::println("join       {}", vv | join);
    std::println("zip        {}", zip(v, w));
    std::println("enumerate  {}", w | enumerate);
    std::println("chunk      {}", v | chunk(3));
    std::println("slide      {}", v | slide(5));
    std::println("adjacent   {}", v | pairwise);
    std::println("stride     {}", v | stride(3));
    std::println("cartesian  {}",
                 cartesian_product(w | take(2), iota(1, 3)));
}
