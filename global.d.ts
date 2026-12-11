// Memberi tahu TypeScript bahwa import file .css (mis. import "./styles/index.css") valid.
// Next.js sendiri yang memproses CSS-nya saat build/dev.
declare module "*.css";
