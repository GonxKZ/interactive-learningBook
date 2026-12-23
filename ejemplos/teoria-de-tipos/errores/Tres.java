class Tres {
    static class Animal {}
    static class Perro extends Animal {
        int huesos = 3;
    }

    public static void main(String[] args) {
        Animal animal = new Animal();
        Perro perro = (Perro) animal;
        System.out.println(perro.huesos);
    }
}
