volatile int luz;

unsigned reparte(unsigned total, unsigned personas) {
    luz = 1;
    return total / personas;
}
