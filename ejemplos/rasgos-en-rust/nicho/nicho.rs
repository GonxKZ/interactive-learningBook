use std::num::NonZeroU32;

fn main() {
    println!("&u8         {:2} {:2}", size_of::<&u8>(), size_of::<Option<&u8>>());
    println!("Box<u64>    {:2} {:2}", size_of::<Box<u64>>(), size_of::<Option<Box<u64>>>());
    println!("String      {:2} {:2}", size_of::<String>(), size_of::<Option<String>>());
    println!("bool        {:2} {:2}", size_of::<bool>(), size_of::<Option<bool>>());
    println!("char        {:2} {:2}", size_of::<char>(), size_of::<Option<char>>());
    println!("NonZeroU32  {:2} {:2}", size_of::<NonZeroU32>(), size_of::<Option<NonZeroU32>>());
    println!("u32         {:2} {:2}", size_of::<u32>(), size_of::<Option<u32>>());
    println!("u64         {:2} {:2}", size_of::<u64>(), size_of::<Option<u64>>());

    for uno in [Some(false), Some(true), None] {
        // SAFETY: un `Option<bool>` ocupa un byte, y cualquier byte vale como `u8`.
        let byte = unsafe { std::mem::transmute::<Option<bool>, u8>(uno) };
        println!("{uno:?} es el byte {byte}");
    }
}
