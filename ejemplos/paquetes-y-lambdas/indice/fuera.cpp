template <typename... Ts>
int quinto(Ts... n) { return n...[5]; }

int main() { return quinto(1, 2, 3); }
