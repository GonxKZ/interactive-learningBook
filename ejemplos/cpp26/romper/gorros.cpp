// dos ^ seguidos
struct C {
    int operator^(int) { return 0; }
};
int operator^(int (C::*)(int), C) { return 0; }
int main() { return &C::operator^^C{}; }
