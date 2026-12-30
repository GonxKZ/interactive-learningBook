template <typename... Ts>
int elegir(int cual, Ts... n) { return n...[cual]; }

int main() { return elegir(1, 10, 20, 30); }
