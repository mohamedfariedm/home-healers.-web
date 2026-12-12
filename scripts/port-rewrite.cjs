// Mechanical import rewrites used when porting legacy files. Usage: node scripts/port-rewrite.cjs <dir|file>...
const fs=require("fs"),path=require("path");
const walk=d=>fs.statSync(d).isDirectory()?fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>walk(path.join(d,e.name))):[d];
const ren={getCachedSettings:"getSettings",getCachedCategories:"getCategories",getCachedBlogs:"getBlogs",getCachedHomeData:"getHomeData",getCachedCategory:"getCategory",getCachedServiceBySlug:"getServiceBySlug",getCachedOfferBySlug:"getOfferBySlug",getCachedServices:"getServices",getCachedHomeBlogs:"getHomeBlogs"};
for(const root of process.argv.slice(2))for(const f of walk(root).filter(f=>/\.tsx?$/.test(f))){
 let s=fs.readFileSync(f,"utf8").replace(/\r/g,""),o=s;
 s=s.replace(/@\/app\/api\/api/g,"@/lib/api").replace(/@\/lib\/structured-data/g,"@/lib/seo/structured-data")
  .replace(/import initTranslations from "@\/app\/i18n";/g,'import { getTranslations as initTranslations } from "@/lib/i18n";')
  .replace(/"react-i18next"/g,'"@/lib/i18n/client"').replace(/@\/constants\/whatsapp/g,"@/lib/whatsapp")
  .replace(/components\/Layout/g,"components/layout")
  .replace(/@\/Providers\/route-translations/g,"@/lib/i18n/provider").replace(/<RouteTranslations/g,"<RouteI18n").replace(/<\/RouteTranslations>/g,"</RouteI18n>").replace(/import RouteTranslations from/g,"import RouteI18n from")
  .replace(/@\/app\/\[locale\]\/\(SharedLayout\)\//g,"@/app/[locale]/(site)/")
  .replace(/^export const (revalidate|dynamic) = .*\n/gm,"");
 for(const [a,b] of Object.entries(ren)) s=s.replace(new RegExp("\\b"+a+"\\b","g"),b);
 if(s!==o)fs.writeFileSync(f,s);}
