// `.sql` dosyaları babel-plugin-inline-import ile metin olarak gömülür (bkz. babel.config.js).
declare module '*.sql' {
  const content: string;
  export default content;
}
