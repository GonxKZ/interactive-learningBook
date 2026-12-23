template <typename... Ts>
auto ultimo(Ts... n) -> Ts...[sizeof...(Ts) - 1] {
    return n...[sizeof...(n) - 1];
}

int main() { return ultimo(2.5, 7); }
