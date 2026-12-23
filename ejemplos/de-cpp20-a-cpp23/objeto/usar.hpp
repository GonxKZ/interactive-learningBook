// region: usar
template <class T>
const char *que_es() {
    if constexpr (std::is_lvalue_reference_v<T>)
        return std::is_const_v<std::remove_reference_t<T>> ? "const std::string &" : "std::string &";
    else
        return std::is_const_v<std::remove_reference_t<T>> ? "const std::string &&" : "std::string &&";
}

int main() {
    Caja caja("un libro");
    const Caja fija("un vaso");
    std::println("caja.valor()                    {}", que_es<decltype(caja.valor())>());
    std::println("fija.valor()                    {}", que_es<decltype(fija.valor())>());
    std::println("Caja(\"…\").valor()               {}", que_es<decltype(Caja("…").valor())>());
    std::println("std::move(fija).valor()         {}", que_es<decltype(std::move(fija).valor())>());
}
// endregion
