#include <string_view>

template <typename T>
constexpr std::string_view nombre() {
    std::string_view f = __PRETTY_FUNCTION__;
    f.remove_prefix(f.find("T = ") + 4);
    return f.substr(0, f.find_first_of(";]"));
}
