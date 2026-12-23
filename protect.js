/* Keeps the program's videos, pictures and pages from being saved with the browser's normal tools (shared by index.html and the whiteboard pages).
   shortcut: a web page cannot stop screen recording or developer tools; use a DRM video host if that is ever needed. */
(() => {
  const css = document.createElement("style");
  css.textContent = `img,video{-webkit-touch-callout:none;-webkit-user-drag:none}
@media print{body:not(.can-print)>*{display:none!important}body:not(.can-print)::before{content:"الطباعة متاحة لصفحة الاختبار فقط";font-size:20px}}`;
  document.head.append(css);
  // right click / long press: kept only where the student types (paste, spelling)
  document.addEventListener("contextmenu", e => { if (!e.target.closest("input,textarea,[contenteditable]")) e.preventDefault(); }, true);
  document.addEventListener("dragstart", e => { if (e.target.closest?.("img,video,a")) e.preventDefault(); }, true);
  // e.code too: with an Arabic keyboard Ctrl+S arrives as «س»
  document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && (e.code === "KeyS" || e.key?.toLowerCase() === "s")) e.preventDefault(); }, true);
})();
