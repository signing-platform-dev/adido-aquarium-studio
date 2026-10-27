import { defineConfig } from "vite";
export default defineConfig({
 base:"/",
 build:{sourcemap:false,target:"es2022",rollupOptions:{input:{studio:"index.html",collection:"collection/index.html",privacy:"privacy/index.html"}}},
 server:{strictPort:true}
});
