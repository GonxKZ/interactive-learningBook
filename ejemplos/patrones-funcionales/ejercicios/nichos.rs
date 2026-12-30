fn main() {
    // region: mide
    println!("{}", size_of::<Option<Option<bool>>>());
    println!("{}", size_of::<Option<Option<u32>>>());
    println!("{}", size_of::<Option<(u32, bool)>>());
    println!("{}", size_of::<[Option<bool>; 100]>());
    println!("{}", size_of::<Option<Option<&u32>>>());
    // endregion
}
