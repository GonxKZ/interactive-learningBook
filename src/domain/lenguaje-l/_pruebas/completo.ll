%r.Caja = type { i8, double, %l.fn, i64 }
%r.Particula = type { i64, double, double, double, double, i64 }

@g.DOBLE = internal global %l.fn zeroinitializer
@g.ENTRE = internal global i64 zeroinitializer

@t.0 = private unnamed_addr constant { i64, [0 x i8] } { i64 0, [0 x i8] c"" }
@t.1 = private unnamed_addr constant { i64, [2 x i8] } { i64 2, [2 x i8] c"\C3\A1" }
@t.2 = private unnamed_addr constant { i64, [9 x i8] } { i64 9, [9 x i8] c"principal" }
@t.3 = private unnamed_addr constant { i64, [6 x i8] } { i64 6, [6 x i8] c"quieta" }

define internal void @g.DOBLE.calcula() {
  store %l.fn { ptr @f.DOBLE.1, ptr null, i64 5 }, ptr @g.DOBLE
  ret void
}

define internal void @g.ENTRE.calcula() {
  %1 = icmp eq i64 2, 0
  br i1 %1, label %div.1.por_cero, label %div.1.no_cero
div.1.no_cero:
  %2 = icmp eq i64 2, -1
  %3 = icmp eq i64 7, -9223372036854775808
  %4 = and i1 %3, %2
  br i1 %4, label %div.1.no_cabe, label %div.1.cabe
div.1.cabe:
  %5 = sdiv i64 7, 2
  store i64 %5, ptr @g.ENTRE
  ret void
div.1.por_cero:
  call void @l_error(i32 2, i32 3, i32 15)
  unreachable
div.1.no_cabe:
  call void @l_error(i32 1, i32 3, i32 15)
  unreachable
}

define internal i64 @f.DOBLE.1(ptr %l.entorno, i64 %n.arg) {
  %n = alloca i64
  store i64 %n.arg, ptr %n
  %1 = load i64, ptr %n
  %2 = load i64, ptr %n
  %3 = call { i64, i1 } @llvm.sadd.with.overflow.i64(i64 %1, i64 %2)
  %4 = extractvalue { i64, i1 } %3, 1
  br i1 %4, label %suma.1.no_cabe, label %suma.1.cabe
suma.1.cabe:
  %5 = extractvalue { i64, i1 } %3, 0
  ret i64 %5
suma.1.no_cabe:
  call void @l_error(i32 1, i32 2, i32 44)
  unreachable
}

define internal i64 @f.cuentas(ptr %l.entorno, i64 %a.arg, i64 %b.arg) {
  %a = alloca i64
  %b = alloca i64
  %r = alloca i64
  store i64 %a.arg, ptr %a
  store i64 %b.arg, ptr %b
  %1 = load i64, ptr %a
  %2 = load i64, ptr %b
  %3 = call { i64, i1 } @llvm.smul.with.overflow.i64(i64 %2, i64 3)
  %4 = extractvalue { i64, i1 } %3, 1
  br i1 %4, label %mul.1.no_cabe, label %mul.1.cabe
mul.1.cabe:
  %5 = extractvalue { i64, i1 } %3, 0
  %6 = call { i64, i1 } @llvm.ssub.with.overflow.i64(i64 %1, i64 %5)
  %7 = extractvalue { i64, i1 } %6, 1
  br i1 %7, label %resta.1.no_cabe, label %resta.1.cabe
resta.1.cabe:
  %8 = extractvalue { i64, i1 } %6, 0
  store i64 %8, ptr %r
  %9 = load i64, ptr %r
  %10 = call { i64, i1 } @llvm.ssub.with.overflow.i64(i64 0, i64 %9)
  %11 = extractvalue { i64, i1 } %10, 1
  br i1 %11, label %neg.1.no_cabe, label %neg.1.cabe
neg.1.cabe:
  %12 = extractvalue { i64, i1 } %10, 0
  %13 = load i64, ptr %b
  %14 = icmp eq i64 %13, 0
  br i1 %14, label %div.1.por_cero, label %div.1.no_cero
div.1.no_cero:
  %15 = icmp eq i64 %13, -1
  %16 = icmp eq i64 %12, -9223372036854775808
  %17 = and i1 %16, %15
  br i1 %17, label %div.1.no_cabe, label %div.1.cabe
div.1.cabe:
  %18 = sdiv i64 %12, %13
  %19 = icmp eq i64 5, 0
  br i1 %19, label %resto.1.por_cero, label %resto.1.no_cero
resto.1.no_cero:
  %20 = icmp eq i64 5, -1
  %21 = select i1 %20, i64 1, i64 5
  %22 = srem i64 %18, %21
  store i64 %22, ptr %r
  %23 = load i64, ptr %r
  %24 = icmp eq i64 %23, -9223372036854775808
  br i1 %24, label %abs.1.no_cabe, label %abs.1.cabe
abs.1.cabe:
  %25 = call i64 @llvm.abs.i64(i64 %23, i1 true)
  %26 = load i64, ptr %a
  %27 = load i64, ptr %b
  %28 = call i64 @llvm.smin.i64(i64 %26, i64 %27)
  %29 = call { i64, i1 } @llvm.sadd.with.overflow.i64(i64 %25, i64 %28)
  %30 = extractvalue { i64, i1 } %29, 1
  br i1 %30, label %suma.1.no_cabe, label %suma.1.cabe
suma.1.cabe:
  %31 = extractvalue { i64, i1 } %29, 0
  %32 = load i64, ptr %a
  %33 = load i64, ptr %b
  %34 = call i64 @llvm.smax.i64(i64 %32, i64 %33)
  %35 = call { i64, i1 } @llvm.ssub.with.overflow.i64(i64 %31, i64 %34)
  %36 = extractvalue { i64, i1 } %35, 1
  br i1 %36, label %resta.2.no_cabe, label %resta.2.cabe
resta.2.cabe:
  %37 = extractvalue { i64, i1 } %35, 0
  ret i64 %37
mul.1.no_cabe:
  call void @l_error(i32 1, i32 5, i32 17)
  unreachable
resta.1.no_cabe:
  call void @l_error(i32 1, i32 5, i32 13)
  unreachable
neg.1.no_cabe:
  call void @l_error(i32 1, i32 6, i32 7)
  unreachable
div.1.por_cero:
  call void @l_error(i32 2, i32 6, i32 10)
  unreachable
div.1.no_cabe:
  call void @l_error(i32 1, i32 6, i32 10)
  unreachable
resto.1.por_cero:
  call void @l_error(i32 2, i32 6, i32 14)
  unreachable
abs.1.no_cabe:
  call void @l_error(i32 1, i32 7, i32 12)
  unreachable
suma.1.no_cabe:
  call void @l_error(i32 1, i32 7, i32 19)
  unreachable
resta.2.no_cabe:
  call void @l_error(i32 1, i32 7, i32 31)
  unreachable
}

define internal double @f.reales(ptr %l.entorno, double %x.arg, double %y.arg) {
  %x = alloca double
  %y = alloca double
  %a = alloca double
  store double %x.arg, ptr %x
  store double %y.arg, ptr %y
  %1 = load double, ptr %x
  %2 = fneg double %1
  %3 = load double, ptr %y
  %4 = fmul double %3, 0x3FB999999999999A
  %5 = fadd double %2, %4
  %6 = load double, ptr %x
  %7 = fdiv double 2.5, %6
  %8 = load double, ptr %y
  %9 = frem double %7, %8
  %10 = fsub double %5, %9
  store double %10, ptr %a
  %11 = load double, ptr %a
  %12 = call double @llvm.fabs.f64(double %11)
  %13 = load double, ptr %x
  %14 = call double @llvm.sqrt.f64(double %13)
  %15 = call double @llvm.minimum.f64(double %12, double %14)
  %16 = load double, ptr %y
  %17 = call double @llvm.floor.f64(double %16)
  %18 = load double, ptr %x
  %19 = call i64 @l_ent(double %18, i32 11, i32 53)
  %20 = sitofp i64 %19 to double
  %21 = call double @llvm.maximum.f64(double %17, double %20)
  %22 = fadd double %15, %21
  ret double %22
}

define internal ptr @f.textos(ptr %l.entorno, ptr %t.arg, i1 %b.arg, double %x.arg, i64 %n.arg) {
  %t = alloca ptr
  %b = alloca i8
  %x = alloca double
  %n = alloca i64
  store ptr %t.arg, ptr %t
  %1 = zext i1 %b.arg to i8
  store i8 %1, ptr %b
  store double %x.arg, ptr %x
  store i64 %n.arg, ptr %n
  %2 = load ptr, ptr %t
  %3 = call zeroext i1 @l_iguales(ptr %2, ptr @t.0, i32 14, i32 8)
  br i1 %3, label %o.1.fin, label %o.1.derecha
o.1.derecha:
  %4 = load ptr, ptr %t
  %5 = load ptr, ptr %t
  %6 = call ptr @l_une(ptr @t.1, ptr %5, i32 14, i32 25)
  %7 = call zeroext i1 @l_iguales(ptr %4, ptr %6, i32 14, i32 18)
  %8 = xor i1 %7, true
  br label %o.1.fin
o.1.fin:
  %9 = phi i1 [ true, %0 ], [ %8, %o.1.derecha ]
  br i1 %9, label %si.1.cierto, label %si.1.fin
si.1.cierto:
  %10 = load i8, ptr %b
  %11 = trunc i8 %10 to i1
  %12 = select i1 %11, ptr @l_cierto, ptr @l_falso
  %13 = load double, ptr %x
  %14 = call ptr @l_texto_n(double %13)
  %15 = call ptr @l_une(ptr %12, ptr %14, i32 14, i32 49)
  call void @l_escribe(ptr %15, i32 14, i32 32)
  br label %si.1.fin
si.1.fin:
  %16 = load ptr, ptr %t
  %17 = load i64, ptr %n
  %18 = call ptr @l_texto_e(i64 %17)
  %19 = call ptr @l_une(ptr %16, ptr %18, i32 15, i32 21)
  ret ptr %19
}

define internal i1 @f.ordenes(ptr %l.entorno, i64 %a.arg, double %x.arg, i1 %b.arg) {
  %a = alloca i64
  %x = alloca double
  %b = alloca i8
  %e = alloca i8
  %n = alloca i8
  store i64 %a.arg, ptr %a
  store double %x.arg, ptr %x
  %1 = zext i1 %b.arg to i8
  store i8 %1, ptr %b
  %2 = load i64, ptr %a
  %3 = icmp eq i64 %2, 1
  br i1 %3, label %o.5.fin, label %o.5.derecha
o.5.derecha:
  %4 = load i64, ptr %a
  %5 = icmp ne i64 %4, 2
  br label %o.5.fin
o.5.fin:
  %6 = phi i1 [ true, %0 ], [ %5, %o.5.derecha ]
  br i1 %6, label %o.4.fin, label %o.4.derecha
o.4.derecha:
  %7 = load i64, ptr %a
  %8 = icmp slt i64 %7, 3
  br label %o.4.fin
o.4.fin:
  %9 = phi i1 [ true, %o.5.fin ], [ %8, %o.4.derecha ]
  br i1 %9, label %o.3.fin, label %o.3.derecha
o.3.derecha:
  %10 = load i64, ptr %a
  %11 = icmp sle i64 %10, 4
  br label %o.3.fin
o.3.fin:
  %12 = phi i1 [ true, %o.4.fin ], [ %11, %o.3.derecha ]
  br i1 %12, label %o.2.fin, label %o.2.derecha
o.2.derecha:
  %13 = load i64, ptr %a
  %14 = icmp sgt i64 %13, 5
  br label %o.2.fin
o.2.fin:
  %15 = phi i1 [ true, %o.3.fin ], [ %14, %o.2.derecha ]
  br i1 %15, label %o.1.fin, label %o.1.derecha
o.1.derecha:
  %16 = load i64, ptr %a
  %17 = icmp sge i64 %16, 6
  br label %o.1.fin
o.1.fin:
  %18 = phi i1 [ true, %o.2.fin ], [ %17, %o.1.derecha ]
  %19 = zext i1 %18 to i8
  store i8 %19, ptr %e
  %20 = load double, ptr %x
  %21 = fcmp oeq double %20, 1.0
  br i1 %21, label %y.5.derecha, label %y.5.fin
y.5.derecha:
  %22 = load double, ptr %x
  %23 = fcmp une double %22, 2.0
  br label %y.5.fin
y.5.fin:
  %24 = phi i1 [ false, %o.1.fin ], [ %23, %y.5.derecha ]
  br i1 %24, label %y.4.derecha, label %y.4.fin
y.4.derecha:
  %25 = load double, ptr %x
  %26 = fcmp olt double %25, 3.0
  br label %y.4.fin
y.4.fin:
  %27 = phi i1 [ false, %y.5.fin ], [ %26, %y.4.derecha ]
  br i1 %27, label %y.3.derecha, label %y.3.fin
y.3.derecha:
  %28 = load double, ptr %x
  %29 = fcmp ole double %28, 4.0
  br label %y.3.fin
y.3.fin:
  %30 = phi i1 [ false, %y.4.fin ], [ %29, %y.3.derecha ]
  br i1 %30, label %y.2.derecha, label %y.2.fin
y.2.derecha:
  %31 = load double, ptr %x
  %32 = fcmp ogt double %31, 5.0
  br label %y.2.fin
y.2.fin:
  %33 = phi i1 [ false, %y.3.fin ], [ %32, %y.2.derecha ]
  br i1 %33, label %y.1.derecha, label %y.1.fin
y.1.derecha:
  %34 = load double, ptr %x
  %35 = fcmp oge double %34, 6.0
  br label %y.1.fin
y.1.fin:
  %36 = phi i1 [ false, %y.2.fin ], [ %35, %y.1.derecha ]
  %37 = zext i1 %36 to i8
  store i8 %37, ptr %n
  %38 = load i8, ptr %e
  %39 = trunc i8 %38 to i1
  %40 = load i8, ptr %n
  %41 = trunc i8 %40 to i1
  %42 = icmp eq i1 %39, %41
  br i1 %42, label %y.6.derecha, label %y.6.fin
y.6.derecha:
  %43 = load i8, ptr %b
  %44 = trunc i8 %43 to i1
  %45 = icmp ne i1 %44, true
  %46 = xor i1 %45, true
  br label %y.6.fin
y.6.fin:
  %47 = phi i1 [ false, %y.1.fin ], [ %46, %y.6.derecha ]
  ret i1 %47
}

define internal void @f.ramas_vacias(ptr %l.entorno) {
  br i1 true, label %si.1.cierto, label %si.1.falso
si.1.cierto:
  br label %si.1.fin
si.1.falso:
  br label %si.1.fin
si.1.fin:
  ret void
}

define internal i64 @f.ramas(ptr %l.entorno, i64 %a.arg) {
  %a = alloca i64
  store i64 %a.arg, ptr %a
  %1 = load i64, ptr %a
  %2 = icmp slt i64 %1, 0
  br i1 %2, label %si.1.cierto, label %si.1.falso
si.1.cierto:
  ret i64 0
si.1.falso:
  %3 = load i64, ptr %a
  %4 = icmp slt i64 %3, 1
  br i1 %4, label %si.2.cierto, label %si.2.falso
si.2.cierto:
  call void @l_abre(i64 4, i32 24, i32 44)
  call void @f.ramas_vacias(ptr null)
  call void @l_cierra(i64 4)
  br label %si.2.fin
si.2.falso:
  ret i64 2
si.2.fin:
  br label %si.1.fin
si.1.fin:
  %5 = load i64, ptr %a
  %6 = icmp sgt i64 %5, 7
  br i1 %6, label %si.3.cierto, label %si.3.falso
si.3.cierto:
  ret i64 1
si.3.falso:
  ret i64 3
}

define internal %l.fn @f.bucles(ptr %l.entorno, i64 %tope.arg) {
  %tope = alloca i64
  %i.cuenta = alloca i64
  %i.limite = alloca i64
  %i = alloca i64
  %i.cuenta.2 = alloca i64
  %i.limite.2 = alloca i64
  %i.2 = alloca i64
  %i.cuenta.3 = alloca i64
  %i.limite.3 = alloca i64
  %i.3 = alloca i64
  store i64 %tope.arg, ptr %tope
  %suma.celda = call ptr @l_reserva(i64 8)
  store i64 0, ptr %suma.celda
  store i64 0, ptr %i.cuenta
  %1 = load i64, ptr %tope
  store i64 %1, ptr %i.limite
  br label %para.1.mira
para.1.mira:
  %2 = load i64, ptr %i.cuenta
  %3 = load i64, ptr %i.limite
  %4 = icmp slt i64 %2, %3
  br i1 %4, label %para.1.vuelta, label %para.1.fin
para.1.vuelta:
  call void @l_gasta(i32 29, i32 3)
  store i64 %2, ptr %i
  %5 = load i64, ptr %i
  store i64 %5, ptr %i.cuenta.2
  %6 = load i64, ptr %tope
  store i64 %6, ptr %i.limite.2
  br label %para.2.mira
para.2.mira:
  %7 = load i64, ptr %i.cuenta.2
  %8 = load i64, ptr %i.limite.2
  %9 = icmp slt i64 %7, %8
  br i1 %9, label %para.2.vuelta, label %para.2.fin
para.2.vuelta:
  call void @l_gasta(i32 29, i32 23)
  store i64 %7, ptr %i.2
  %10 = load i64, ptr %suma.celda
  %11 = load i64, ptr %i.2
  %12 = call { i64, i1 } @llvm.sadd.with.overflow.i64(i64 %10, i64 %11)
  %13 = extractvalue { i64, i1 } %12, 1
  br i1 %13, label %suma.1.no_cabe, label %suma.1.cabe
suma.1.cabe:
  %14 = extractvalue { i64, i1 } %12, 0
  store i64 %14, ptr %suma.celda
  br label %para.2.paso
para.2.paso:
  %15 = load i64, ptr %i.cuenta.2
  %16 = add i64 %15, 1
  store i64 %16, ptr %i.cuenta.2
  br label %para.2.mira
para.2.fin:
  br label %para.1.paso
para.1.paso:
  %17 = load i64, ptr %i.cuenta
  %18 = add i64 %17, 1
  store i64 %18, ptr %i.cuenta
  br label %para.1.mira
para.1.fin:
  store i64 0, ptr %i.cuenta.3
  store i64 1, ptr %i.limite.3
  br label %para.3.mira
para.3.mira:
  %19 = load i64, ptr %i.cuenta.3
  %20 = load i64, ptr %i.limite.3
  %21 = icmp slt i64 %19, %20
  br i1 %21, label %para.3.vuelta, label %para.3.fin
para.3.vuelta:
  call void @l_gasta(i32 30, i32 3)
  store i64 %19, ptr %i.3
  %22 = load i64, ptr %i.3
  %suma.2.celda = call ptr @l_reserva(i64 8)
  store i64 %22, ptr %suma.2.celda
  %23 = call ptr @l_reserva(i64 8)
  %24 = getelementptr ptr, ptr %23, i64 0
  store ptr %suma.2.celda, ptr %24
  %25 = insertvalue %l.fn { ptr @f.bucles.1, ptr null, i64 4 }, ptr %23, 1
  ret %l.fn %25
para.3.fin:
  %26 = call ptr @l_reserva(i64 8)
  %27 = getelementptr ptr, ptr %26, i64 0
  store ptr %suma.celda, ptr %27
  %28 = insertvalue %l.fn { ptr @f.bucles.2, ptr null, i64 7 }, ptr %26, 1
  ret %l.fn %28
suma.1.no_cabe:
  call void @l_error(i32 1, i32 29, i32 55)
  unreachable
}

define internal i64 @f.bucles.1(ptr %l.entorno) {
  %1 = getelementptr ptr, ptr %l.entorno, i64 0
  %2 = load ptr, ptr %1
  %3 = load i64, ptr %2
  ret i64 %3
}

define internal i64 @f.bucles.2(ptr %l.entorno) {
  %dentro = alloca %l.fn
  %1 = getelementptr ptr, ptr %l.entorno, i64 0
  %2 = load ptr, ptr %1
  %3 = load i64, ptr %2
  %4 = call { i64, i1 } @llvm.sadd.with.overflow.i64(i64 %3, i64 1)
  %5 = extractvalue { i64, i1 } %4, 1
  br i1 %5, label %suma.1.no_cabe, label %suma.1.cabe
suma.1.cabe:
  %6 = extractvalue { i64, i1 } %4, 0
  %7 = getelementptr ptr, ptr %l.entorno, i64 0
  %8 = load ptr, ptr %7
  store i64 %6, ptr %8
  %9 = call ptr @l_reserva(i64 8)
  %10 = getelementptr ptr, ptr %l.entorno, i64 0
  %11 = load ptr, ptr %10
  %12 = getelementptr ptr, ptr %9, i64 0
  store ptr %11, ptr %12
  %13 = insertvalue %l.fn { ptr @f.bucles.3, ptr null, i64 4 }, ptr %9, 1
  store %l.fn %13, ptr %dentro
  %14 = load %l.fn, ptr %dentro
  %15 = extractvalue %l.fn %14, 0
  %16 = extractvalue %l.fn %14, 1
  %17 = extractvalue %l.fn %14, 2
  call void @l_abre_valor(i64 %17, i32 31, i32 97)
  %18 = call i64 %15(ptr %16)
  call void @l_cierra(i64 %17)
  ret i64 %18
suma.1.no_cabe:
  call void @l_error(i32 1, i32 31, i32 38)
  unreachable
}

define internal i64 @f.bucles.3(ptr %l.entorno) {
  %1 = getelementptr ptr, ptr %l.entorno, i64 0
  %2 = load ptr, ptr %1
  %3 = load i64, ptr %2
  ret i64 %3
}

define internal i64 @f.ent_de(ptr %l.entorno, i64 %n.arg) {
  %n = alloca i64
  store i64 %n.arg, ptr %n
  %1 = load i64, ptr %n
  ret i64 %1
}

define internal i64 @f.valores(ptr %l.entorno, %l.fn %f.arg, ptr %c.arg) {
  %f = alloca %l.fn
  %c = alloca ptr
  %otra = alloca ptr
  %nueva = alloca ptr
  %g = alloca %l.fn
  store %l.fn %f.arg, ptr %f
  store ptr %c.arg, ptr %c
  %1 = load ptr, ptr %c
  %2 = call ptr @l_reserva(i64 48)
  call void @llvm.memcpy.p0.p0.i64(ptr %2, ptr %1, i64 48, i1 false)
  %3 = load ptr, ptr %c
  %4 = getelementptr inbounds %r.Caja, ptr %3, i32 0, i32 0
  %5 = load i8, ptr %4
  %6 = trunc i8 %5 to i1
  %7 = xor i1 %6, true
  %8 = getelementptr inbounds %r.Caja, ptr %2, i32 0, i32 0
  %9 = zext i1 %7 to i8
  store i8 %9, ptr %8
  %10 = load %l.fn, ptr @g.DOBLE
  %11 = getelementptr inbounds %r.Caja, ptr %2, i32 0, i32 2
  store %l.fn %10, ptr %11
  store ptr %2, ptr %otra
  %12 = call ptr @l_reserva(i64 48)
  %13 = load ptr, ptr %otra
  %14 = getelementptr inbounds %r.Caja, ptr %13, i32 0, i32 3
  %15 = load i64, ptr %14
  %16 = getelementptr inbounds %r.Caja, ptr %12, i32 0, i32 3
  store i64 %15, ptr %16
  %17 = getelementptr inbounds %r.Caja, ptr %12, i32 0, i32 2
  store %l.fn { ptr @f.ent_de, ptr null, i64 4 }, ptr %17
  %18 = load %l.fn, ptr %f
  %19 = load ptr, ptr %c
  %20 = getelementptr inbounds %r.Caja, ptr %19, i32 0, i32 1
  %21 = load double, ptr %20
  %22 = extractvalue %l.fn %18, 0
  %23 = extractvalue %l.fn %18, 1
  %24 = extractvalue %l.fn %18, 2
  call void @l_abre_valor(i64 %24, i32 36, i32 57)
  %25 = call double %22(ptr %23, double %21)
  call void @l_cierra(i64 %24)
  %26 = getelementptr inbounds %r.Caja, ptr %12, i32 0, i32 1
  store double %25, ptr %26
  %27 = getelementptr inbounds %r.Caja, ptr %12, i32 0, i32 0
  %28 = zext i1 false to i8
  store i8 %28, ptr %27
  store ptr %12, ptr %nueva
  store %l.fn { ptr @n.raiz, ptr null, i64 0 }, ptr %g
  %29 = load %l.fn, ptr %g
  %30 = load ptr, ptr %nueva
  %31 = getelementptr inbounds %r.Caja, ptr %30, i32 0, i32 1
  %32 = load double, ptr %31
  %33 = extractvalue %l.fn %29, 0
  %34 = extractvalue %l.fn %29, 1
  %35 = extractvalue %l.fn %29, 2
  call void @l_abre_valor(i64 %35, i32 38, i32 3)
  %36 = call double %33(ptr %34, double %32)
  call void @l_cierra(i64 %35)
  %37 = load ptr, ptr %nueva
  %38 = getelementptr inbounds %r.Caja, ptr %37, i32 0, i32 2
  %39 = load %l.fn, ptr %38
  %40 = extractvalue %l.fn %39, 0
  %41 = extractvalue %l.fn %39, 1
  %42 = extractvalue %l.fn %39, 2
  call void @l_abre_valor(i64 %42, i32 39, i32 12)
  %43 = call i64 %40(ptr %41, i64 1)
  call void @l_cierra(i64 %42)
  ret i64 %43
}

define internal ptr @f.quieta(ptr %l.entorno, ptr %p.arg, double %dt.arg) {
  %p = alloca ptr
  %dt = alloca double
  store ptr %p.arg, ptr %p
  store double %dt.arg, ptr %dt
  %1 = load ptr, ptr %p
  %2 = call ptr @l_reserva(i64 48)
  call void @llvm.memcpy.p0.p0.i64(ptr %2, ptr %1, i64 48, i1 false)
  %3 = load double, ptr @l_lado
  %4 = load double, ptr @l_radio
  %5 = fsub double %3, %4
  %6 = getelementptr inbounds %r.Particula, ptr %2, i32 0, i32 1
  store double %5, ptr %6
  %7 = load ptr, ptr %p
  %8 = getelementptr inbounds %r.Particula, ptr %7, i32 0, i32 5
  %9 = load i64, ptr %8
  %10 = getelementptr inbounds %r.Particula, ptr %2, i32 0, i32 5
  store i64 %9, ptr %10
  ret ptr %2
}

define internal void @f.principal(ptr %l.entorno) {
  call void @l_abre(i64 10, i32 42, i32 18)
  %1 = call %l.fn @f.bucles(ptr null, i64 3)
  call void @l_cierra(i64 10)
  %2 = extractvalue %l.fn %1, 0
  %3 = extractvalue %l.fn %1, 1
  %4 = extractvalue %l.fn %1, 2
  call void @l_abre_valor(i64 %4, i32 42, i32 18)
  %5 = call i64 %2(ptr %3)
  call void @l_cierra(i64 %4)
  %6 = call ptr @l_reserva(i64 48)
  %7 = getelementptr inbounds %r.Caja, ptr %6, i32 0, i32 0
  %8 = zext i1 true to i8
  store i8 %8, ptr %7
  %9 = getelementptr inbounds %r.Caja, ptr %6, i32 0, i32 1
  store double 1.0, ptr %9
  %10 = load %l.fn, ptr @g.DOBLE
  %11 = getelementptr inbounds %r.Caja, ptr %6, i32 0, i32 2
  store %l.fn %10, ptr %11
  %12 = getelementptr inbounds %r.Caja, ptr %6, i32 0, i32 3
  store i64 3, ptr %12
  call void @l_abre(i64 8, i32 42, i32 31)
  %13 = call i64 @f.valores(ptr null, %l.fn { ptr @f.principal.1, ptr null, i64 4 }, ptr %6)
  call void @l_cierra(i64 8)
  ret void
}

define internal double @f.principal.1(ptr %l.entorno, double %x.arg) {
  %x = alloca double
  store double %x.arg, ptr %x
  %1 = load double, ptr %x
  ret double %1
}

@l_declaraciones = constant [2 x ptr] [ptr @g.DOBLE.calcula, ptr @g.ENTRE.calcula]
@l_cuantas_declaraciones = constant i64 2
@l_principal = constant %l.entrada { ptr @t.2, ptr @f.principal, i64 8, i32 42, i32 4 }
@l_reglas = constant [1 x %l.entrada] [%l.entrada { ptr @t.3, ptr @f.quieta, i64 7, i32 41, i32 7 }]
@l_cuantas_reglas = constant i64 1
