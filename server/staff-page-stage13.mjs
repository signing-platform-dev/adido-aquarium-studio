import {STAFF_HTML_V11} from "./staff-page-stage11.mjs";

/** Responsive staff layout improvements. 100% authenticated private Worker.
 * This composition creates no external requests or data submission pathways.
 */
const css=`
html{scroll-behavior:smooth}
#stage13-navigation{display:flex;gap:9px;flex-wrap:wrap;margin:0 0 16px}
#stage13-navigation a{color:#184d3f;text-decoration:none;background:#f8fffa;border:1px solid #bbd5c5;
  font-size:14px;font-weight:700;min-height:44px;padding:11px 15px;display:inline-flex;align-items:center;border-radius:10px}
#stage13-navigation a:hover{background:#e2f2e7}
#stage13-navigation a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,
textarea:focus-visible{outline:3px solid #326fbd;outline-offset:3px}
#stage13-navigation a[aria-current="page"]{background:#dcefe3}
#stage13-main{min-width:0}
#stage13-main .card,#stage13-main section{min-width:0}
#stage13-main p,#stage13-main h1,#stage13-main h2,#stage13-main h3,
#stage13-main .muted{overflow-wrap:anywhere}
#stage13-main pre,#stage13-main textarea{max-width:100%;overflow-wrap:anywhere}
#stage13-main button{min-height:44px;max-width:100%;white-space:normal;overflow-wrap:anywhere}
#stage13-main .cols>*{min-width:0}
#stage13-main .grid>*{min-width:0}
#stage13-main .rows>*{min-width:0}
#stage13-main .dRow{max-width:100%;overflow-wrap:anywhere}
@media(max-width:760px){
  header{padding:19px 16px}
  header strong{font-size:21px}
  #stage13-main{margin:16px auto;padding:0 12px}
  #stage13-main .cols,#stage13-main .grid{grid-template-columns:minmax(0,1fr)}
  #stage13-main .card{padding:16px;border-radius:12px}
  #stage13-main input,#stage13-main select,#stage13-main textarea{font-size:16px}
  #stage13-navigation{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  #stage13-navigation a{justify-content:center;text-align:center;padding:10px}
}
@media(max-width:340px){
  #stage13-navigation{grid-template-columns:1fr}
  #stage13-main .card{padding:12px}
}
@media(prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
}
`;
const navigation=`
<nav id="stage13-navigation" aria-label="Private dashboard sections">
  <a href="#stage11-readiness">Access status</a>
  <a href="#stage13-enquiries">Enquiries</a>
  <a href="#stage5b">Manufacturing</a>
  <a href="#stage5d">Operations</a>
</nav>
`;
export const STAFF_HTML_V13=STAFF_HTML_V11
  .replace("</style>",css+"</style>")
  .replace("<main>","<main id=\"stage13-main\">"+navigation)
  .replace('<div class="cols"><section class="card"><h2>Enquiries</h2>',
    '<div class="cols" id="stage13-enquiries"><section class="card"><h2>Enquiries</h2>');
