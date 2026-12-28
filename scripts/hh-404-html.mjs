const res = await fetch("http://localhost:3001/this-page-does-not-exist-hh-qa");
const html = await res.text();
console.log("status", res.status);
console.log(html.slice(0, 2500));
console.log("-----TAIL-----");
console.log(html.slice(-1500));
