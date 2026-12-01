/** Side-effect CSS imports (`import "./file.css"`). CSS modules stay on Next's `*.module.css` types. */
declare module "*.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}
