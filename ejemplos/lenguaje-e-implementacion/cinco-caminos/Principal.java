class Suma {
  static int suma(int a, int b) {
    return Math.addExact(a, b);
  }
}

class Principal {
  static int bucle(int s) {
    return Suma.suma(s, 1);
  }

  public static void main(String[] args) {
    System.out.println("empieza");
    System.out.println(bucle(6));
    System.out.println(bucle(9));
    try {
      System.out.println(bucle(2_147_483_647));
    } catch (ArithmeticException error) {
      for (var marco : error.getStackTrace()) System.out.println("  estaba en " + marco.getMethodName());
      System.out.println("lo recoge main");
    }
  }
}
