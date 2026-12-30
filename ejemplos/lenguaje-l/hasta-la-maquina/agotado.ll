; agotado.l traducido a LLVM IR.

; Una función como valor: su código, las variables que se lleva y los niveles que ocupa.
%l.fn = type { ptr, ptr, i64 }
; Lo que el anfitrión puede llamar: nombre, código, niveles, línea y columna.
%l.entrada = type { ptr, ptr, i64, i32, i32 }

; Lo que queda para esta llamada del anfitrión.
@l_presupuesto = external global i64
@l_niveles = external global i64
; Dónde está la llamada en marcha, para las funciones nativas que llegan como valor.
@l_linea = external global i32
@l_columna = external global i32
@l_radio = external constant double
@l_lado = external constant double

@l_cierto = private unnamed_addr constant { i64, [6 x i8] } { i64 6, [6 x i8] c"cierto" }
@l_falso = private unnamed_addr constant { i64, [5 x i8] } { i64 5, [5 x i8] c"falso" }

; El resto del anfitrión está escrito en C.
declare void @l_error(i32, i32, i32) cold noreturn
declare ptr @l_reserva(i64)
declare void @l_escribe(ptr, i32, i32)
declare ptr @l_texto_e(i64)
declare ptr @l_texto_n(double)
declare ptr @l_une(ptr, ptr, i32, i32)
declare zeroext i1 @l_iguales(ptr, ptr, i32, i32)

declare { i64, i1 } @llvm.sadd.with.overflow.i64(i64, i64)
declare { i64, i1 } @llvm.ssub.with.overflow.i64(i64, i64)
declare { i64, i1 } @llvm.smul.with.overflow.i64(i64, i64)
declare i64 @llvm.abs.i64(i64, i1)
declare i64 @llvm.smin.i64(i64, i64)
declare i64 @llvm.smax.i64(i64, i64)
declare double @llvm.sqrt.f64(double)
declare double @llvm.floor.f64(double)
declare double @llvm.fabs.f64(double)
declare double @llvm.minimum.f64(double, double)
declare double @llvm.maximum.f64(double, double)
declare void @llvm.memcpy.p0.p0.i64(ptr, ptr, i64, i1)

; Gasta una unidad de presupuesto.
define internal void @l_gasta(i32 %linea, i32 %columna) alwaysinline {
  %1 = load i64, ptr @l_presupuesto
  %2 = icmp eq i64 %1, 0
  br i1 %2, label %agotado, label %queda
queda:
  %3 = sub i64 %1, 1
  store i64 %3, ptr @l_presupuesto
  ret void
agotado:
  call void @l_error(i32 4, i32 %linea, i32 %columna)
  unreachable
}

; Abre una llamada: gasta una unidad y ocupa los niveles de la función.
define internal void @l_abre(i64 %niveles, i32 %linea, i32 %columna) alwaysinline {
  call void @l_gasta(i32 %linea, i32 %columna)
  %1 = load i64, ptr @l_niveles
  %2 = icmp ugt i64 %niveles, %1
  br i1 %2, label %no_cabe, label %cabe
cabe:
  %3 = sub i64 %1, %niveles
  store i64 %3, ptr @l_niveles
  ret void
no_cabe:
  call void @l_error(i32 5, i32 %linea, i32 %columna)
  unreachable
}

; Lo mismo con una función que llega como valor. Las nativas ocupan 0 niveles y no gastan.
define internal void @l_abre_valor(i64 %niveles, i32 %linea, i32 %columna) alwaysinline {
  store i32 %linea, ptr @l_linea
  store i32 %columna, ptr @l_columna
  %1 = icmp eq i64 %niveles, 0
  br i1 %1, label %lista, label %propia
propia:
  call void @l_abre(i64 %niveles, i32 %linea, i32 %columna)
  br label %lista
lista:
  ret void
}

; Al volver de una llamada quedan libres sus niveles.
define internal void @l_cierra(i64 %niveles) alwaysinline {
  %1 = load i64, ptr @l_niveles
  %2 = add i64 %1, %niveles
  store i64 %2, ptr @l_niveles
  ret void
}

; De `Num` a `Ent`, quitando los decimales. Con `nan` ninguna de las dos comparaciones se cumple.
define internal i64 @l_ent(double %x, i32 %linea, i32 %columna) alwaysinline {
  %1 = fcmp oge double %x, 0xC3E0000000000000
  %2 = fcmp olt double %x, 0x43E0000000000000
  %3 = and i1 %1, %2
  br i1 %3, label %cabe, label %no_cabe
cabe:
  %4 = fptosi double %x to i64
  ret i64 %4
no_cabe:
  call void @l_error(i32 3, i32 %linea, i32 %columna)
  unreachable
}

; Las funciones nativas, con la forma de cualquier otra, por si el programa las usa como valor.
define internal void @n.escribe(ptr %l.entorno, ptr %texto) {
  %1 = load i32, ptr @l_linea
  %2 = load i32, ptr @l_columna
  call void @l_escribe(ptr %texto, i32 %1, i32 %2)
  ret void
}
define internal double @n.raiz(ptr %l.entorno, double %x) {
  %1 = call double @llvm.sqrt.f64(double %x)
  ret double %1
}
define internal double @n.suelo(ptr %l.entorno, double %x) {
  %1 = call double @llvm.floor.f64(double %x)
  ret double %1
}
define internal double @n.num(ptr %l.entorno, i64 %n) {
  %1 = sitofp i64 %n to double
  ret double %1
}
define internal i64 @n.ent(ptr %l.entorno, double %x) {
  %1 = load i32, ptr @l_linea
  %2 = load i32, ptr @l_columna
  %3 = call i64 @l_ent(double %x, i32 %1, i32 %2)
  ret i64 %3
}

@t.0 = private unnamed_addr constant { i64, [9 x i8] } { i64 9, [9 x i8] c"principal" }

; region: principal
define internal void @f.principal(ptr %l.entorno) {
  %s = alloca i64
  %i.cuenta = alloca i64
  %i.limite = alloca i64
  %i = alloca i64
  %j.cuenta = alloca i64
  %j.limite = alloca i64
  %j = alloca i64
  store i64 0, ptr %s
  store i64 0, ptr %i.cuenta
  store i64 1000, ptr %i.limite
  br label %para.1.mira
para.1.mira:
  %1 = load i64, ptr %i.cuenta
  %2 = load i64, ptr %i.limite
  %3 = icmp slt i64 %1, %2
  br i1 %3, label %para.1.vuelta, label %para.1.fin
para.1.vuelta:
  call void @l_gasta(i32 3, i32 5)
  store i64 %1, ptr %i
  store i64 0, ptr %j.cuenta
  store i64 999, ptr %j.limite
  br label %para.2.mira
para.2.mira:
  %4 = load i64, ptr %j.cuenta
  %5 = load i64, ptr %j.limite
  %6 = icmp slt i64 %4, %5
  br i1 %6, label %para.2.vuelta, label %para.2.fin
para.2.vuelta:
  call void @l_gasta(i32 4, i32 9)
  store i64 %4, ptr %j
  %7 = load i64, ptr %s
  %8 = call { i64, i1 } @llvm.sadd.with.overflow.i64(i64 %7, i64 1)
  %9 = extractvalue { i64, i1 } %8, 1
  br i1 %9, label %suma.1.no_cabe, label %suma.1.cabe
suma.1.cabe:
  %10 = extractvalue { i64, i1 } %8, 0
  store i64 %10, ptr %s
  br label %para.2.paso
para.2.paso:
  %11 = load i64, ptr %j.cuenta
  %12 = add i64 %11, 1
  store i64 %12, ptr %j.cuenta
  br label %para.2.mira
para.2.fin:
  br label %para.1.paso
para.1.paso:
  %13 = load i64, ptr %i.cuenta
  %14 = add i64 %13, 1
  store i64 %14, ptr %i.cuenta
  br label %para.1.mira
para.1.fin:
  %15 = load i64, ptr %s
  %16 = call ptr @l_texto_e(i64 %15)
  call void @l_escribe(ptr %16, i32 8, i32 5)
  ret void
suma.1.no_cabe:
  call void @l_error(i32 1, i32 5, i32 19)
  unreachable
}
; endregion

@l_declaraciones = constant [0 x ptr] []
@l_cuantas_declaraciones = constant i64 0
@l_principal = constant %l.entrada { ptr @t.0, ptr @f.principal, i64 9, i32 1, i32 4 }
@l_reglas = constant [0 x %l.entrada] []
@l_cuantas_reglas = constant i64 0
